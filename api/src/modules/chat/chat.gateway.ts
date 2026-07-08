import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { Logger } from '@nestjs/common'
import { ChatService } from './chat.service'
import { NotificationsService } from '../notifications/notifications.service'

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private server: Server

  private readonly logger = new Logger(ChatGateway.name)

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly chatService: ChatService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '')
      if (!token) { client.disconnect(); return }

      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('jwt.secret') ?? this.configService.get('JWT_SECRET'),
      })
      client.data.userId = payload.sub
      client.join(`user:${payload.sub}`)
      this.logger.debug(`Chat: user ${payload.sub} connected`)
    } catch {
      client.disconnect()
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Chat: socket ${client.id} disconnected`)
  }

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string }
  ) {
    client.join(`conv:${data.conversationId}`)
    await this.chatService.markRead(data.conversationId, client.data.userId)
    const conversation = await this.chatService.getConversationByIdForUser(data.conversationId, client.data.userId)
    const unread = await this.chatService.getUnreadCount(client.data.userId)
    this.server.to(`user:${client.data.userId}`).emit('conversation_updated', conversation)
    this.server.to(`user:${client.data.userId}`).emit('chat_unread_count', unread)
    client.emit('joined_conversation', { conversationId: data.conversationId })
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; content: string; type?: string; clientMessageId?: string }
  ) {
    const message = await this.chatService.sendMessage(
      data.conversationId,
      client.data.userId,
      data.content,
      data.type ?? 'TEXT'
    )
    const emittedMessage = {
      ...message,
      clientMessageId: data.clientMessageId,
    }
    const conversation = await this.chatService.getConversationById(data.conversationId)
    this.server.to(`conv:${data.conversationId}`).emit('new_message', emittedMessage)
    await Promise.all(
      conversation.participants.map(async (participant) => {
        const personalizedConversation = await this.chatService.getConversationByIdForUser(data.conversationId, participant.userId)
        const unread = await this.chatService.getUnreadCount(participant.userId)
        this.server.to(`user:${participant.userId}`).emit('conversation_updated', personalizedConversation)
        this.server.to(`user:${participant.userId}`).emit('chat_unread_count', unread)
      })
    )

    const sender = conversation.participants.find((participant) => participant.userId === client.data.userId)?.user
    const senderName =
      [sender?.firstName, sender?.lastName].filter(Boolean).join(' ') ||
      sender?.email?.split('@')[0] ||
      'Someone'

    const recipients = conversation.participants.filter((participant) => participant.userId !== client.data.userId)
    if (recipients.length > 0) {
      await this.notificationsService.createBulk(
        recipients.map((participant) => ({
          userId: participant.userId,
          title: 'New message received',
          message: `${senderName}: ${data.content}`,
          type: 'MESSAGE_RECEIVED',
          link: this.getRoleMessageLink(participant.user.role, client.data.userId),
          metadata: {
            conversationId: data.conversationId,
            senderId: client.data.userId,
          },
        }))
      )
    }

    return emittedMessage
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; isTyping: boolean }
  ) {
    client.to(`conv:${data.conversationId}`).emit('user_typing', {
      userId: client.data.userId,
      isTyping: data.isTyping,
    })
  }

  private getRoleMessageLink(role?: string, participantId?: string) {
    const base =
      role === 'CANDIDATE' || role === 'STUDENT'
        ? '/candidate/messages'
        : role === 'EMPLOYER' || role === 'HIRING_MANAGER' || role === 'RECRUITER' || role === 'INTERVIEWER'
          ? '/employer/messages'
          : role === 'TPO' || role === 'PLACEMENT_OFFICER' || role === 'INSTITUTE_ADMIN'
            ? '/institute/messages'
            : '/admin/messages'

    return participantId ? `${base}?participantId=${participantId}` : base
  }
}
