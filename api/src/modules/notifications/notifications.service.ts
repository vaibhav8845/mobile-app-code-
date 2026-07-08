import { Injectable } from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'
import { NotificationsGateway } from './notifications.gateway'

export interface CreateNotificationInput {
  userId: string
  title: string
  message: string
  type: string
  link?: string
  metadata?: Record<string, unknown>
}

const NOTIFICATION_TYPE_MAP: Record<string, string> = {
  APPLICATION: 'APPLICATION_UPDATE',
  APPLICATION_UPDATE: 'APPLICATION_UPDATE',
  INTERVIEW: 'INTERVIEW_SCHEDULED',
  INTERVIEW_SCHEDULED: 'INTERVIEW_SCHEDULED',
  OFFER: 'OFFER_RECEIVED',
  OFFER_RECEIVED: 'OFFER_RECEIVED',
  MESSAGE: 'MESSAGE_RECEIVED',
  MESSAGE_RECEIVED: 'MESSAGE_RECEIVED',
  VERIFICATION: 'VERIFICATION_UPDATE',
  VERIFICATION_UPDATE: 'VERIFICATION_UPDATE',
  PAYMENT: 'PAYMENT_UPDATE',
  PAYMENT_UPDATE: 'PAYMENT_UPDATE',
  ADMIN: 'ADMIN_NOTICE',
  ADMIN_NOTICE: 'ADMIN_NOTICE',
  ALERT: 'SYSTEM_ALERT',
  SYSTEM_ALERT: 'SYSTEM_ALERT',
}

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
  ) {}

  private normalizeType(type: string) {
    return NOTIFICATION_TYPE_MAP[type] ?? type
  }

  async create(input: CreateNotificationInput) {
    const notification = await this.prisma.notification.create({
      data: {
        recipientId: input.userId,
        title: input.title,
        body: input.message,
        type: this.normalizeType(input.type) as any,
        actionUrl: input.link,
        data: input.metadata ? (input.metadata as any) : undefined,
      },
    })
    this.gateway.sendToUser(input.userId, 'notification', notification)
    return notification
  }

  async createBulk(inputs: CreateNotificationInput[]) {
    const notifications = await this.prisma.$transaction(
      inputs.map((n) =>
        this.prisma.notification.create({
          data: {
            recipientId: n.userId,
            title: n.title,
            body: n.message,
            type: this.normalizeType(n.type) as any,
            actionUrl: n.link,
            data: n.metadata ? (n.metadata as any) : undefined,
          },
        })
      )
    )
    notifications.forEach((n) =>
      this.gateway.sendToUser(n.recipientId, 'notification', n)
    )
    return notifications
  }

  async findMyNotifications(
    userId: string,
    { page, limit }: { page?: number; limit?: number }
  ) {
    const p = Math.max(1, Number(page) || 1)
    const l = Math.min(100, Math.max(1, Number(limit) || 20))
    const [data, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { recipientId: userId },
        orderBy: { createdAt: 'desc' },
        skip: (p - 1) * l,
        take: l,
      }),
      this.prisma.notification.count({ where: { recipientId: userId } }),
      this.prisma.notification.count({ where: { recipientId: userId, isRead: false } }),
    ])

    return {
      data,
      meta: {
        total,
        page: p,
        limit: l,
        totalPages: Math.ceil(total / l),
        unreadCount,
      },
    }
  }

  async markRead(id: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, recipientId: userId },
      data: { isRead: true, readAt: new Date() },
    })
  }

  async markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { recipientId: userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    })
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { recipientId: userId, isRead: false },
    })
    return { count }
  }

  async deleteNotification(id: string, userId: string) {
    return this.prisma.notification.deleteMany({ where: { id, recipientId: userId } })
  }
}
