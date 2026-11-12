
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class FriendsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // =====================================
  // SEARCH USERS
  // =====================================

  async searchUsers(userId: string, q?: string) {
    const query = q?.trim();

    if (!query || query.length < 2 || query.length > 50) {
      throw new BadRequestException(
        'Search must contain 2 to 50 characters',
      );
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
      orderBy: {
        name: 'asc',
      },
      take: 20,
    });
  }

  // =====================================
  // SEND FRIEND REQUEST
  // =====================================

  async sendFriendRequest(
    senderId: string,
    receiverId: string,
  ) {
    // 1. Prevent sending request to yourself
    if (senderId === receiverId) {
      throw new BadRequestException(
        'You cannot send a friend request to yourself',
      );
    }

    // 2. Verify receiver exists
    const receiver = await this.prisma.user.findUnique({
      where: {
        id: receiverId,
      },
      select: {
        id: true,
      },
    });

    if (!receiver) {
      throw new NotFoundException(
        'Receiver not found',
      );
    }

    // 3. Check existing requests in both directions
    const existingRequest =
      await this.prisma.friendRequest.findFirst({
        where: {
          OR: [
            {
              senderId: senderId,
              receiverId: receiverId,
            },
            {
              senderId: receiverId,
              receiverId: senderId,
            },
          ],
        },
      });

    if (existingRequest) {
      throw new ConflictException(
        'Friend request already exists between these users',
      );
    }

    // 4. Save friend request
    try {
      const friendRequest =
        await this.prisma.friendRequest.create({
          data: {
            senderId: senderId,
            receiverId: receiverId,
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

      return friendRequest;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Friend request already exists',
        );
      }

      throw error;
    }
  }
}
