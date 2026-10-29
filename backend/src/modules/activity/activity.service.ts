import { Injectable } from "@nestjs/common";
import { ActivityType, Prisma } from "@prisma/client";
import { PrismaService } from "prisma/prisma.service";

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async logActivity(data: {
    type: ActivityType;
    actorId: string;
    orgId?: string;
    documentId?: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    return this.prisma.activity.create({
      data: {
        type: data.type,
        actorId: data.actorId,
        orgId: data.orgId,
        documentId: data.documentId,
        metadata: data.metadata,
      },
    });
  }
}
