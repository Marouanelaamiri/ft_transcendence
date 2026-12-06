import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { PrismaService } from '../../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { ChatRealtimeService } from './../chat-realtime.service';
import { ModerationService } from '../../ai/moderation.service';

@Injectable()
export class MessageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chatRealtimeService: ChatRealtimeService,
    private readonly moderationService: ModerationService,
  ) {}

  private readonly messageRateLimits = new Map<string, number[]>();
  private readonly messageRateLimitCleanupTimers = new Map<
    string,
    NodeJS.Timeout
  >();

  private async ensureConversationAccess(
    userId: string,
    conversationId: string,
  ) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (
      !conversation ||
      (conversation.userAId !== userId && conversation.userBId !== userId)
    ) {
      throw new NotFoundException('Conversation not found');
    }

    /// [start] iaskour
    /// Allow access to previous messages if the other user is deleted
    if (!conversation.userAId || !conversation.userBId) {
      return;
    }
    return conversation;
  }

  /// [end]
  private checkMessageRateLimit(userId: string) {
    const now = Date.now();
    const windowMs = 10_000;
    const maxMessages = 10;
    // if (!friendship) {
    // throw new ForbiddenException("You can only chat with friends");
    // }

    // 1. Get previous timestamps
    const previous = this.messageRateLimits.get(userId) ?? [];

    // 2. Keep only timestamps within last 10 seconds
    const recent = previous.filter((timestamp) => now - timestamp < windowMs);

    // 3. Check limit
    if (recent.length >= maxMessages) {
      throw new HttpException(
        'Too many messages. Try again shortly.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // 4. Register accepted attempt
    recent.push(now);
    this.messageRateLimits.set(userId, recent);

    // 5. Cancel previous cleanup timer
    clearTimeout(this.messageRateLimitCleanupTimers.get(userId));

    // 6. Schedule automatic cleanup
    const timer = setTimeout(() => {
      this.messageRateLimits.delete(userId);
      this.messageRateLimitCleanupTimers.delete(userId);
    }, windowMs);

    timer.unref();

    this.messageRateLimitCleanupTimers.set(userId, timer);
  }

  // Send message

  async sendMessage(userId: string, conversationId: string, content: string) {
    const text = content?.trim();

    if (!text || text.length > 2000) {
      throw new BadRequestException(
        'Message must contain 1 to 2000 characters',
      );
    }

    // 1. Rate limiting
    this.checkMessageRateLimit(userId);

    // 2. Check conversation access
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (
      !conversation ||
      (conversation.userAId !== userId && conversation.userBId !== userId)
    ) {
      throw new NotFoundException('Conversation not found');
    }

    // Prevent sending messages to deleted users
    if (!conversation.userAId || !conversation.userBId) {
      throw new ForbiddenException('Cannot chat with a deleted user');
    }

    // Check friendship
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

    // 3. AI moderation outside the transaction
    let result;

    try {
      result = await this.moderationService.check(text);
    } catch {
      throw new ServiceUnavailableException(
        'Content moderation is temporarily unavailable',
      );
    }

    if (result.blocked) {
      throw new UnprocessableEntityException(
        'Message blocked by content moderation',
      );
    }

    // 4. Database transaction
    const { message, recipientId } = await this.prisma.$transaction(
      async (tx) => {
        // Recheck conversation access
        const currentConversation = await tx.conversation.findUnique({
          where: { id: conversationId },
        });

        if (
          !currentConversation ||
          (currentConversation.userAId !== userId &&
            currentConversation.userBId !== userId)
        ) {
          throw new NotFoundException('Conversation not found');
        }

        // Check deleted users
        if (
          currentConversation.userAId === null ||
          currentConversation.userBId === null
        ) {
          throw new ForbiddenException('Cannot chat with a deleted user');
        }

        // Recheck friendship after moderation
        const currentFriendship = await tx.friendship.findUnique({
          where: {
            userAId_userBId: {
              userAId: currentConversation.userAId,
              userBId: currentConversation.userBId,
            },
          },
        });

        if (!currentFriendship) {
          throw new ForbiddenException('You can only chat with friends');
        }

        // Get recipient
        const recipientId =
          currentConversation.userAId === userId
            ? currentConversation.userBId
            : currentConversation.userAId;

        // Save message
        const message = await tx.message.create({
          data: {
            content: text,
            senderId: userId,
            conversationId,
          },
        });

        // Update conversation
        await tx.conversation.update({
          where: { id: conversationId },
          data: {
            updatedAt: new Date(),
          },
        });

        return {
          message,
          recipientId,
        };
      },
    );

    // 5. Real-time message delivery after transaction
    this.chatRealtimeService.emitMessage(recipientId, message);

    return message;
  }

  async getMessages(
    userId: string,
    conversationId: string,
    before?: string,
    limit: number = 50,
  ) {
    // 1. Verify conversation access
    await this.ensureConversationAccess(userId, conversationId);

    // 2. Prepare query conditions
    const where: Prisma.MessageWhereInput = {
      conversationId,
    };

    // 3. Find cursor if provided
    if (before) {
      const cursor = await this.prisma.message.findFirst({
        where: {
          id: before,
          conversationId,
        },
        select: {
          id: true,
          createdAt: true,
        },
      });

      if (!cursor) {
        throw new NotFoundException('Message cursor not found');
      }

      // 4. Fetch messages older than cursor
      where.OR = [
        {
          createdAt: {
            lt: cursor.createdAt,
          },
        },
        {
          createdAt: cursor.createdAt,
          id: {
            lt: cursor.id,
          },
        },
      ];
    }

    // 5. Fetch message page
    const messages = await this.prisma.message.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });

    // 6. Return oldest to newest
    return messages.reverse();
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
      await this.ensureConversationAccess(userId, conversationId);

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
}
