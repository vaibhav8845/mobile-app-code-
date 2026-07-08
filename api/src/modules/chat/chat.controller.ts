import { Controller, Get, Post, Param, Query, UseGuards, Body } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { ChatService } from './chat.service'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { CurrentUser } from '@/common/decorators/current-user.decorator'

@ApiTags('Chat')
@ApiBearerAuth()
@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  @ApiOperation({ summary: 'Get my conversations' })
  getConversations(@CurrentUser() user: any) {
    return this.chatService.getMyConversations(user.id)
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get my unread message count' })
  getUnreadCount(@CurrentUser() user: any) {
    return this.chatService.getUnreadCount(user.id)
  }

  @Get('users')
  @ApiOperation({ summary: 'Search users for starting a conversation' })
  searchUsers(@CurrentUser() user: any, @Query('q') q?: string) {
    return this.chatService.searchUsers(user.id, user.role, q)
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Get a specific available user for chat' })
  getUserById(@CurrentUser() user: any, @Param('id') id: string) {
    return this.chatService.getAvailableUserById(user.id, user.role, id)
  }

  @Post('conversations')
  @ApiOperation({ summary: 'Start or get a conversation with another user' })
  startConversation(
    @CurrentUser() user: any,
    @Body('participantId') participantId: string
  ) {
    return this.chatService.getOrCreateConversation(user.id, participantId)
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Get messages in a conversation' })
  getMessages(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number
  ) {
    return this.chatService.getMessages(id, user.id, { cursor, limit })
  }

  @Post('conversations/:id/messages')
  @ApiOperation({ summary: 'Send a message in a conversation via HTTP fallback' })
  sendMessage(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body('content') content: string,
    @Body('type') type?: string,
  ) {
    return this.chatService.sendMessage(id, user.id, content, type ?? 'TEXT')
  }
}
