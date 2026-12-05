import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}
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
    const friendIds = new Set(await this.getFriendIds(userId));

    const conversations = await this.prisma.conversation.findMany({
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

        messages: {
          take: 1,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            content: true,
            senderId: true,
            createdAt: true,
          },
        },
      },

      orderBy: {
        updatedAt: 'desc',
      },
    });

    return conversations.map(({ messages, ...conversation }) => {
      const otherUserId =
        conversation.userAId === userId
          ? conversation.userBId
          : conversation.userAId;

      return {
        ...conversation,
        lastMessage: messages[0] ?? null,
        // isFriend: friendIds.has(otherUserId),
        isFriend: otherUserId !== null && friendIds.has(otherUserId),
      };
    });
  }

  async getRecipientId(userId: string, conversationId: string) {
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

  async getFriendIds(userId: string) {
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
