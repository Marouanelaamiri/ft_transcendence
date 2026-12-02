import {
  NotFoundException,
  BadRequestException,
  Injectable,
} from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { Role, ActivityType, UserStatus } from "@prisma/client";
import { DocumentGateway } from "../../documents/document.gateway";
import { memoryStorage } from "multer";

@Injectable()
export class MembershipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentGateway: DocumentGateway,
  ) {}

  async getMemebers(workspaceId: string) {
    return this.prisma.membership.findMany({
      where: {
        workspaceId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            status: true,
          },
        },
      },
    });
  }

  async removeMember(workspaceId: string, userId: string, actorId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId,
        },
      },
      include: {
        user: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!membership) {
      throw new NotFoundException("Member not found in this workspace");
    }

    if (
      membership.role === Role.ADMIN &&
      membership.user.status === UserStatus.ACTIVE
    ) {
      const activeAdminCount = await this.prisma.membership.count({
        where: {
          workspaceId,
          role: Role.ADMIN,
          user: {
            status: UserStatus.ACTIVE,
          },
        },
      });
      if (activeAdminCount <= 1) {
        throw new BadRequestException("Cannot remove the last workspace admin");
      }
    }

    await this.prisma.$transaction(async (tx) => {
      const result = await tx.membership.deleteMany({
        where: {
          workspaceId,
          userId,
        },
      });

      if (result.count === 0) {
        throw new NotFoundException("Member not found in this workspace");
      }
      await tx.activity.create({
        data: {
          type: ActivityType.MEMBER_REMOVED,
          actorId,
          workspaceId,
          metadata: {
            targetUserId: userId,
            previousRole: membership.role,
          },
        },
      });
    });

    // Stop existing document subscriptions only after the database removal succeeds.
    this.documentGateway.revokeWorkspaceAccess(workspaceId, userId);

    return {
      message: "Member removed successfully",
    };
  }

  async changeMemberRole(
    workspaceId: string,
    userId: string,
    role: Role,
    actorId: string,
  ) {
    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId,
        },
      },
      include: {
        user: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!membership) {
      throw new NotFoundException("Member not found in this workspace");
    }

    if (membership.user.status !== UserStatus.ACTIVE) {
      throw new BadRequestException(
        "Cannot change the role of an inactive user",
      );
    }

    // am adding this check just to not add a new activity if nothing change
    if (membership.role === role) {
      const {user, ...membershipData} = membership;
      return membershipData; 
    }

    if (membership.role === Role.ADMIN && role !== Role.ADMIN) {
      const activeAdminCount  = await this.prisma.membership.count({
        where: {
          workspaceId,
          role: Role.ADMIN,
          user: {
            status: UserStatus.ACTIVE
          }
        },
      });
      if (activeAdminCount <= 1) {
        throw new BadRequestException("Workspace must have at least one active admin");
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedMember = await tx.membership.update({
        where: {
          userId_workspaceId: {
            userId,
            workspaceId,
          },
        },
        data: {
          role,
        },
      });

      await tx.activity.create({
        data: {
          type: ActivityType.MEMBER_ROLE_CHANGED,
          actorId,
          workspaceId,
          metadata: {
            targetUserId: userId,
            previousRole: membership.role,
            newRole: role,
          },
        },
      });
      return updatedMember;
    });
  }
}
