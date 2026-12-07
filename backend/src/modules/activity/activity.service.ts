import { Injectable } from "@nestjs/common";
import { ActivityType, Prisma } from "@prisma/client";
import { PrismaService } from "prisma/prisma.service";

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async getActivities(userId: string) {
    const weekAgo = new Date();
    weekAgo.setHours(0, 0, 0, 0);
    weekAgo.setDate(weekAgo.getDate() - 6);

    const activities = await this.prisma.activity.findMany({
      where: {
        actorId: userId,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        document: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    const messagesSent = await this.prisma.message.count({
      where: {
        senderId: userId,
        createdAt: {
          gte: weekAgo,
        },
      },
    });

    return {
      activities,
      messagesSent,
    };
  }
}
