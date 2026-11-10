
import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class FriendsService {
  constructor(private readonly prisma: PrismaService) {}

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
}
