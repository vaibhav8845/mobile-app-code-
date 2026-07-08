import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly userIdentitySelect = {
    id: true,
    email: true,
    firstName: true,
    lastName: true,
    avatarUrl: true,
    role: true,
    candidateProfile: {
      select: {
        firstName: true,
        lastName: true,
        displayName: true,
        avatarUrl: true,
      },
    },
    employerProfile: {
      select: {
        company: {
          select: {
            name: true,
          },
        },
      },
    },
    instituteProfile: {
      select: {
        institute: {
          select: {
            name: true,
          },
        },
      },
    },
  }

  private readonly adminRoles = ['ADMIN', 'SUPER_ADMIN', 'SUPPORT']
  private readonly employerRoles = ['EMPLOYER', 'HIRING_MANAGER', 'RECRUITER', 'INTERVIEWER']
  private readonly instituteRoles = ['TPO', 'PLACEMENT_OFFICER', 'INSTITUTE_ADMIN']
  private readonly candidateRoles = ['CANDIDATE', 'STUDENT']

  private readonly conversationInclude = {
    participants: {
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
            role: true,
            candidateProfile: {
              select: {
                firstName: true,
                lastName: true,
                displayName: true,
                avatarUrl: true,
              },
            },
            employerProfile: {
              select: {
                company: {
                  select: {
                    name: true,
                  },
                },
              },
            },
            instituteProfile: {
              select: {
                institute: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    },
    messages: {
      take: 1,
      orderBy: { createdAt: 'desc' as const },
    },
    _count: { select: { messages: true } },
  }

  private mapUserIdentity(user: any) {
    const candidateName =
      user?.candidateProfile?.displayName ||
      [user?.candidateProfile?.firstName, user?.candidateProfile?.lastName].filter(Boolean).join(' ')
    const directName = [user?.firstName, user?.lastName].filter(Boolean).join(' ')
    const orgName =
      user?.employerProfile?.company?.name ||
      user?.instituteProfile?.institute?.name
    const emailName = user?.email?.split('@')?.[0]

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName ?? user.candidateProfile?.firstName ?? undefined,
      lastName: user.lastName ?? user.candidateProfile?.lastName ?? undefined,
      avatarUrl: user.avatarUrl ?? user.candidateProfile?.avatarUrl ?? undefined,
      displayName: candidateName || directName || orgName || emailName || 'User',
      organizationName: orgName || undefined,
    }
  }

  private normalizeSearchText(value?: string | null) {
    return (value ?? '')
      .toLowerCase()
      .replace(/,/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  private compactSearchText(value?: string | null) {
    return this.normalizeSearchText(value).replace(/\s+/g, '')
  }

  private matchesSearchText(source: string, query?: string | null) {
    const normalizedQuery = this.normalizeSearchText(query)
    if (!normalizedQuery) return true

    const normalizedSource = this.normalizeSearchText(source)
    if (normalizedSource.includes(normalizedQuery)) return true

    const compactQuery = this.compactSearchText(query)
    const compactSource = this.compactSearchText(source)
    return !!compactQuery && compactSource.includes(compactQuery)
  }

  private matchesUserSearch(user: ReturnType<ChatService['mapUserIdentity']>, query?: string | null) {
    const haystack = [
      user.displayName,
      user.email,
      user.firstName,
      user.lastName,
      user.organizationName,
      user.role,
    ]
      .filter(Boolean)
      .join(' ')

    return this.matchesSearchText(haystack, query)
  }

  private mapConversationParticipants(conversation: any) {
    return {
      ...conversation,
      participants: conversation.participants.map((participant: any) => ({
        ...participant,
        user: this.mapUserIdentity(participant.user),
      })),
    }
  }

  private async enrichConversationForUser(conversation: any, userId: string) {
    const normalizedConversation = this.mapConversationParticipants(conversation)
    const participant = normalizedConversation.participants.find((item: any) => item.userId === userId)
    const unreadCount = await this.prisma.message.count({
      where: {
        chatId: normalizedConversation.id,
        senderId: { not: userId },
        deletedAt: null,
        ...(participant?.lastReadAt ? { createdAt: { gt: participant.lastReadAt } } : {}),
      },
    })

    return {
      ...normalizedConversation,
      lastMessage: normalizedConversation.lastMessage ?? normalizedConversation.messages?.[0]?.content ?? '',
      unreadCount,
    }
  }

  async getOrCreateConversation(participantAId: string, participantBId: string) {
    const existing = await this.prisma.chat.findMany({
      where: {
        type: 'DIRECT',
        AND: [
          { participants: { some: { userId: participantAId } } },
          { participants: { some: { userId: participantBId } } },
        ],
      },
      include: this.conversationInclude,
    })
    const directConversation = existing.find((chat) => chat.participants.length === 2)
    if (directConversation) return this.enrichConversationForUser(directConversation, participantAId)

    const created = await this.prisma.chat.create({
      data: {
        type: 'DIRECT',
        participants: {
          createMany: {
            data: [{ userId: participantAId }, { userId: participantBId }],
          },
        },
      },
      include: this.conversationInclude,
    })

    return this.enrichConversationForUser(created, participantAId)
  }

  async getMyConversations(userId: string) {
    const conversations = await this.prisma.chat.findMany({
      where: { participants: { some: { userId } } },
      include: this.conversationInclude,
      orderBy: { updatedAt: 'desc' },
    })

    return Promise.all(conversations.map((conversation) => this.enrichConversationForUser(conversation, userId)))
  }

  async getConversationById(chatId: string) {
    const conversation = await this.prisma.chat.findUnique({
      where: { id: chatId },
      include: this.conversationInclude,
    })
    if (!conversation) throw new NotFoundException('Conversation not found')
    return conversation
  }

  async getConversationByIdForUser(chatId: string, userId: string) {
    const conversation = await this.getConversationById(chatId)
    return this.enrichConversationForUser(conversation, userId)
  }

  async searchUsers(userId: string, currentUserRole?: string, query?: string) {
    const allowedRoles = this.getAllowedSearchRoles(currentUserRole)
    const users = await this.prisma.user.findMany({
      where: {
        id: { not: userId },
        deletedAt: null,
        status: 'ACTIVE',
        role: allowedRoles.length ? { in: allowedRoles as any } : undefined,
      },
      select: this.userIdentitySelect,
      orderBy: { createdAt: 'desc' },
      take: query?.trim() ? 250 : 100,
    })

    return users
      .map((user) => this.mapUserIdentity(user))
      .filter((user) => this.matchesUserSearch(user, query))
  }

  async getAvailableUserById(userId: string, currentUserRole: string | undefined, targetUserId: string) {
    const allowedRoles = this.getAllowedSearchRoles(currentUserRole)
    const user = await this.prisma.user.findFirst({
      where: {
        id: targetUserId,
        deletedAt: null,
        status: 'ACTIVE',
        role: allowedRoles.length ? { in: allowedRoles as any } : undefined,
      },
      select: this.userIdentitySelect,
    })

    if (!user || user.id === userId) {
      throw new NotFoundException('User not available for chat')
    }

    return this.mapUserIdentity(user)
  }

  private getAllowedSearchRoles(currentUserRole?: string) {
    if (!currentUserRole) return []

    const allChatRoles = [
      ...this.adminRoles,
      ...this.employerRoles,
      ...this.instituteRoles,
      ...this.candidateRoles,
    ]

    if (this.adminRoles.includes(currentUserRole)) {
      return allChatRoles
    }

    if (this.candidateRoles.includes(currentUserRole)) {
      return allChatRoles
    }

    if (this.employerRoles.includes(currentUserRole)) {
      return allChatRoles
    }

    if (this.instituteRoles.includes(currentUserRole)) {
      return allChatRoles
    }

    return []
  }

  async getMessages(
    chatId: string,
    userId: string,
    { cursor, limit = 30 }: { cursor?: string; limit?: number }
  ) {
    const participant = await this.prisma.chatParticipant.findFirst({
      where: { chatId, userId },
    })
    if (!participant) throw new ForbiddenException('Not a participant of this conversation')

    const messages = await this.prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    })

    return { messages: messages.reverse(), nextCursor: messages[0]?.id ?? null }
  }

  async sendMessage(
    chatId: string,
    senderId: string,
    content: string,
    type: string = 'TEXT'
  ) {
    const participant = await this.prisma.chatParticipant.findFirst({
      where: { chatId, userId: senderId },
    })
    if (!participant) throw new ForbiddenException('Not a participant of this conversation')

    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: { chatId, senderId, content, type },
        include: {
          sender: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
        },
      }),
      this.prisma.chat.update({
        where: { id: chatId },
        data: { updatedAt: new Date(), lastMessage: content, lastMessageAt: new Date() },
      }),
    ])

    return message
  }

  async markRead(chatId: string, userId: string) {
    await this.prisma.chatParticipant.updateMany({
      where: { chatId, userId },
      data: { lastReadAt: new Date() },
    })
  }

  async getUnreadCount(userId: string) {
    const participants = await this.prisma.chatParticipant.findMany({
      where: { userId },
      select: { chatId: true, lastReadAt: true },
    })

    const counts = await Promise.all(
      participants.map((participant) =>
        this.prisma.message.count({
          where: {
            chatId: participant.chatId,
            senderId: { not: userId },
            deletedAt: null,
            ...(participant.lastReadAt ? { createdAt: { gt: participant.lastReadAt } } : {}),
          },
        })
      )
    )

    return { count: counts.reduce((sum, value) => sum + value, 0) }
  }
}
