import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  // creat conversation

  async createConversation(userId: string, otherUserId: string) {
    // 1. Prevent conversation with yourself
    if (userId === otherUserId) {
      throw new BadRequestException(
        'You cannot create a conversation with yourself',
      );
    }

    // 2. Normalize user order
    const [userAId, userBId] = [userId, otherUserId].sort();

    // 3. Check friendship
    const friendship = await this.prisma.friendship.findUnique({
      where: {
        userAId_userBId: {
          userAId,
          userBId,
        },
      },
    });

    if (!friendship) {
      throw new ForbiddenException('You can only chat with friends');
    }

    // 4. Create or retrieve conversation
    return this.prisma.conversation.upsert({
      where: {
        userAId_userBId: {
          userAId,
          userBId,
        },
      },
      update: {},
      create: {
        userAId,
        userBId,
      },
      select: {
        id: true,
        userAId: true,
        userBId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // get conversation
  async getConversations(userId: string) {
    return this.prisma.conversation.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
      },

      include: {
        userA: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },

        userB: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },

      orderBy: {
        updatedAt: 'desc',
      },
    });
  }

  async sendMessage(userId: string, conversationId: string, content: string) {
    const text = content?.trim();

    if (!text || text.length > 2000) {
      throw new BadRequestException(
        'Message must contain 1 to 2000 characters',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Find conversation
      const conversation = await tx.conversation.findUnique({
        where: { id: conversationId },
      });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }

      // 2. Check if sender belongs to conversation
      if (conversation.userAId !== userId && conversation.userBId !== userId) {
        throw new NotFoundException('Conversation not found');
      }

      // 3. Check if users are still friends
      const friendship = await tx.friendship.findUnique({
        where: {
          userAId_userBId: {
            userAId: conversation.userAId,
            userBId: conversation.userBId,
          },
        },
      });

      if (!friendship) {
        throw new ForbiddenException('You can only chat with friends');
      }

      // 4. Save message
      const message = await tx.message.create({
        data: {
          content: text,
          senderId: userId,
          conversationId,
        },
      });

      // 5. Update conversation activity time
      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      return message;
    });
  }

  // get message
  async getMessages(userId: string, conversationId: string) {
    // 1. Find conversation
    const conversation = await this.prisma.conversation.findUnique({
      where: {
        id: conversationId,
      },
    });

    // 2. Verify that the user belongs to this conversation
    if (
      !conversation ||
      (conversation.userAId !== userId && conversation.userBId !== userId)
    ) {
      throw new NotFoundException('Conversation not found');
    }

    // 3. Check if the two users are still friends
    const friendship = await this.prisma.friendship.findUnique({
      where: {
        userAId_userBId: {
          userAId: conversation.userAId,
          userBId: conversation.userBId,
        },
      },
    });

    if (!friendship) {
      throw new ForbiddenException('You can only chat with friends');
    }

    // 4. Fetch latest 50 messages
    const messages = await this.prisma.message.findMany({
      where: {
        conversationId,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 50,
    });

    // 5. Return messages from oldest to newest
    return messages.reverse();
  }

  // Verify that the user can access this conversation
  private async ensureConversationAccess(
    userId: string,
    conversationId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
    });

    if (
      !conversation ||
      (conversation.userAId !== userId && conversation.userBId !== userId)
    ) {
      throw new NotFoundException('Conversation not found');
    }

    const friendship = await db.friendship.findUnique({
      where: {
        userAId_userBId: {
          userAId: conversation.userAId,
          userBId: conversation.userBId,
        },
      },
    });

    if (!friendship) {
      throw new ForbiddenException('You can only chat with friends');
    }
  }

  // get unread messages count
  async getUnreadCount(userId: string, conversationId: string) {
    await this.ensureConversationAccess(userId, conversationId);

    const unreadCount = await this.prisma.message.count({
      where: {
        conversationId,
        senderId: { not: userId },
        readAt: null,
      },
    });

    return { unreadCount };
  }

  // Mark incoming messages as read
  async markMessagesAsRead(userId: string, conversationId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.ensureConversationAccess(userId, conversationId, tx);

      const result = await tx.message.updateMany({
        where: {
          conversationId,
          senderId: { not: userId },
          readAt: null,
        },
        data: {
          readAt: new Date(),
        },
      });

      return {
        updatedCount: result.count,
      };
    });
  }

  async getRecipientId(
    userId: string,
    conversationId: string,
  ): Promise<string> {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      select: {
        userAId: true,
        userBId: true,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation.userAId === userId
      ? conversation.userBId
      : conversation.userAId;
  }

  async getFriendIds(userId: string): Promise<string[]> {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      select: {
        userAId: true,
        userBId: true,
      },
    });

    return friendships.map((friendship) =>
      friendship.userAId === userId ? friendship.userBId : friendship.userAId,
    );
  }
}
