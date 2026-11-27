
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // creat notif

  async createNotification(
    userId: string,
    type: NotificationType,
    actorId?: string,
    referenceId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;

    return db.notification.create({
      data: {
        userId,
        type,
        actorId: actorId ?? null,
        referenceId: referenceId ?? null,
      },
    });
  }

  // get notif

  async getNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      select: {
        id: true,
        type: true,
        referenceId: true,
        isRead: true,
        createdAt: true,
        actor: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  // count unread notif

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });

    return { unreadCount: count };
  }

  // mark notif as read

  async markAsRead(
    userId: string,
    notificationId: string,
  ) {
    const result = await this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
      },
      data: { isRead: true },
    });

    if (result.count === 0) {
      throw new NotFoundException(
        'Notification not found',
      );
    }

    return {
      message: 'Notification marked as read',
    };
  }

  // mark all notif as read

  async markAllAsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: { isRead: true },
    });

    return {
      message: 'All notifications marked as read',
      updatedCount: result.count,
    };
  }
}
