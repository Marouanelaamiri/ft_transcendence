import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { ChatRealtimeService } from '../chat/chat-realtime.service';

@Injectable()
export class FriendsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly notificationsGateway: NotificationsGateway,
    private readonly chatRealtimeService: ChatRealtimeService,
  ) {}

  // search user

  async searchUsers(userId: string, q?: string) {
    const query = q?.trim();

    if (!query || query.length < 2 || query.length > 50) {
      throw new BadRequestException('Search must contain 2 to 50 characters');
    }
    return this.prisma.user.findMany({
      where: {
        id: { not: userId },
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
      },
      orderBy: { name: 'asc' },
      take: 20,
    });
  }

  // send friend request

  async sendFriendRequest(senderId: string, receiverId: string) {
    if (senderId === receiverId) {
      throw new BadRequestException('you cannot add yourself');
    }

    const receiver = await this.prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true },
    });

    if (!receiver) {
      throw new NotFoundException('receiver not found');
    }

    const [userAId, userBId] = [senderId, receiverId].sort();

    const friendship = await this.prisma.friendship.findUnique({
      where: {
        userAId_userBId: { userAId, userBId },
      },
    });

    if (friendship) {
      throw new ConflictException('you are already friends');
    }

    const directions = [
      { senderId, receiverId },
      { senderId: receiverId, receiverId: senderId },
    ];

    try {
      const { friendRequest, notification } = await this.prisma.$transaction(
        async (tx) => {
          // Block pending or accepted requests in both directions
          const existing = await tx.friendRequest.findFirst({
            where: {
              OR: directions,
              status: {
                in: ['PENDING', 'ACCEPTED'],
              },
            },
          });

          if (existing) {
            throw new ConflictException('friend request already exists');
          }

          // Clear previously rejected requests in both directions
          await tx.friendRequest.deleteMany({
            where: {
              OR: directions,
              status: 'REJECTED',
            },
          });

          // Create new pending request
          const friendRequest = await tx.friendRequest.create({
            data: {
              senderId,
              receiverId,
              status: 'PENDING',
            },
            select: {
              id: true,
              senderId: true,
              receiverId: true,
              status: true,
              createdAt: true,
            },
          });

          // Save notification in same transaction
          const notification =
            await this.notificationsService.createNotification(
              receiverId,
              'FRIEND_REQUEST_RECEIVED',
              senderId,
              friendRequest.id,
              tx,
            );

          return { friendRequest, notification };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      // Notify only after successful commit
      this.notificationsGateway.notifyUser(receiverId, notification);

      return friendRequest;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException('friend request conflict, please retry');
      }

      throw error;
    }
  }

  // get received friend request

  async getReceivedRequests(userId: string) {
    return this.prisma.friendRequest.findMany({
      where: {
        receiverId: userId,
        status: 'PENDING',
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
        sender: {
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

  // accept friend request

  async acceptFriendRequest(userId: string, requestId: string) {
    try {
      const { friendship, notification, senderId } =
        await this.prisma.$transaction(async (tx) => {
          // 1. Accept pending request
          const result = await tx.friendRequest.updateMany({
            where: {
              id: requestId,
              receiverId: userId,
              status: 'PENDING',
            },
            data: {
              status: 'ACCEPTED',
            },
          });

          if (result.count !== 1) {
            throw new NotFoundException('pending friend request not found');
          }

          // 2. Get request participants
          const request = await tx.friendRequest.findUniqueOrThrow({
            where: { id: requestId },
            select: {
              senderId: true,
              receiverId: true,
            },
          });

          // 3. Create friendship
          const [userAId, userBId] = [
            request.senderId,
            request.receiverId,
          ].sort();

          const friendship = await tx.friendship.create({
            data: { userAId, userBId },
            select: {
              id: true,
              createdAt: true,
            },
          });

          // 4. Save notification
          const notification =
            await this.notificationsService.createNotification(
              request.senderId,
              'FRIEND_REQUEST_ACCEPTED',
              request.receiverId,
              requestId,
              tx,
            );

          return {
            friendship,
            notification,
            senderId: request.senderId,
          };
        });

      // 5. Send real-time notification after commit
      this.notificationsGateway.notifyUser(senderId, notification);
      this.chatRealtimeService.emitFriendshipChanged(userId, senderId);

      return {
        message: 'friend request accepted',
        friendship,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'friendship already exists or a concurrent change occurred',
        );
      }

      throw error;
    }
  }

  // reject friend request

  async rejectFriendRequest(userId: string, requestId: string) {
    const result = await this.prisma.friendRequest.updateMany({
      where: {
        id: requestId,
        receiverId: userId,
        status: 'PENDING',
      },
      data: {
        status: 'REJECTED',
      },
    });

    if (result.count !== 1) {
      throw new NotFoundException('pending friend request not found');
    }

    return {
      message: 'friend request rejected',
    };
  }

  // get friend list

  async getFriends(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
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
      orderBy: { createdAt: 'desc' },
    });

    return friendships.map((friendship) => ({
      friendshipId: friendship.id,
      createdAt: friendship.createdAt,
      user: friendship.userAId === userId ? friendship.userB : friendship.userA,
    }));
  }

  // remove friends

  async removeFriend(userId: string, friendUserId: string) {
    if (userId === friendUserId) {
      throw new BadRequestException('You cannot remove yourself');
    }

    const [userAId, userBId] = [userId, friendUserId].sort();

    const response = await this.prisma.$transaction(async (tx) => {
      const result = await tx.friendship.deleteMany({
        where: {
          userAId,
          userBId,
        },
      });

      if (result.count === 0) {
        throw new NotFoundException('Friendship not found');
      }

      // Allow users to send a new request later.
      await tx.friendRequest.deleteMany({
        where: {
          status: 'ACCEPTED',
          OR: [
            {
              senderId: userId,
              receiverId: friendUserId,
            },
            {
              senderId: friendUserId,
              receiverId: userId,
            },
          ],
        },
      });

      return {
        message: 'Friend removed successfully',
      };
    });

    // Notify both users AFTER database commit
    this.chatRealtimeService.emitFriendshipChanged(userId, friendUserId);

    return response;
  }

  // id user after request: PENDING
  async getSentRequests(userId: string) {
    return this.prisma.friendRequest.findMany({
      where: {
        senderId: userId,
        status: 'PENDING',
      },
      select: {
        receiverId: true,
        receiver: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
