import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Role, ActivityType, UserStatus } from "@prisma/client";
import { PrismaService } from "../../../../prisma/prisma.service";
import { DocumentGateway } from "../../documents/document.gateway";

@Injectable()
export class WorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentGateway: DocumentGateway,
  ) {}

  async checkActivity(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        status: true,
      },
    });

    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException("Account access denied");
    }
  }

  async getWorkspace(id: string) {
    const workspace = await this.prisma.workspace.findUnique({
      where: {
        id,
      },
      include: {
        _count: {
          select: {
            memberships: true,
            documents: true,
          },
        },
        memberships: {
          orderBy: { createdAt: "asc" },
          take: 3,
          select: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException("Workspace not found");
    }

    const activeAdmins = await this.prisma.membership.count({
      where: {
        workspaceId: id,
        role: Role.ADMIN,
        user: {
          status: UserStatus.ACTIVE,
        },
      },
    });

    const memberAvatars = workspace.memberships.map((member) => member.user);

    const { memberships, _count, ...workspaceData } = workspace;

    return {
      ...workspaceData,
      membersCount: _count.memberships,
      documentsCount: _count.documents,
      memberAvatars,
      isUnmanaged: activeAdmins === 0,
    };
  }

  async getWorkspaces(userId: string) {
    await this.checkActivity(userId);
    const workspaces = await this.prisma.workspace.findMany({
      where: {
        memberships: {
          some: {
            userId,
          },
        },
      },
      include: {
        _count: {
          select: {
            memberships: true,
            documents: true,
          },
        },
        memberships: {
          orderBy: { createdAt: "asc" },
          select: {
            userId: true,
            role: true,
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                status: true,
              },
            },
          },
        },
      },
    });
    return workspaces.map((workspace) => {
      const hasActiveAdmin = workspace.memberships.some(
        (member) =>
          member.role === Role.ADMIN &&
          member.user.status === UserStatus.ACTIVE,
      );
      const currentMember = workspace.memberships.find(
        (membership) => membership.userId === userId,
      );
      const memberAvatars = workspace.memberships.slice(0, 3).map((member) => ({
        id: member.user.id,
        name: member.user.name,
        avatarUrl: member.user.avatarUrl,
      }));
      return {
        id: workspace.id,
        name: workspace.name,
        icon: workspace.icon,
        createdAt: workspace.createdAt,
        updatedAt: workspace.updatedAt,
        role: currentMember?.role,

        membersCount: workspace._count.memberships,
        documentsCount: workspace._count.documents,
        memberAvatars,

        status: workspace.status,
        suspensionReason: workspace.suspensionReason,
        suspendedAt: workspace.suspendedAt,

        isUnmanaged: !hasActiveAdmin,
      };
    });
  }

  async createWorkspace(
    name: string,
    icon: string | undefined,
    userId: string,
  ) {
    await this.checkActivity(userId);
    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name,
          icon: icon ?? "folder",
        },
      });
      await tx.membership.create({
        data: {
          userId,
          workspaceId: workspace.id,
          role: Role.ADMIN,
        },
      });

      /// record workspace creation ctivity
      await tx.activity.create({
        data: {
          type: ActivityType.WORKSPACE_CREATED,
          actorId: userId,
          workspaceId: workspace.id,
          metadata: {
            workspaceName: workspace.name,
          },
        },
      });

      return {
        ...workspace,
        role: Role.ADMIN,
        isUnmanaged: false,
      };
    });
  }

  async updateWorkspace(id: string, name: string) {
    const workspace = await this.prisma.workspace.findUnique({
      where: {
        id,
      },
      select: { id: true },
    });

    if (!workspace) {
      throw new NotFoundException("Workspace not found");
    }

    return this.prisma.workspace.update({
      where: { id },
      data: { name },
    });
  }

  async deleteWorkspace(id: string) {
    await this.getWorkspace(id);

    const { workspace, deletedDocuments } = await this.prisma.$transaction(async (tx) => {
      // Return the exact document IDs removed by this transaction.
      const deletedDocuments = await tx.$queryRaw<{ id: string }[]>`
        DELETE FROM "Document" WHERE "workspaceId" = ${id} RETURNING "id"
      `;
      const workspace = await tx.workspace.delete({
        where: {
          id,
        },
      });
      return { workspace, deletedDocuments };
    });

    // Open editors should leave only after the deletion commits.
    for (const document of deletedDocuments) {
      this.documentGateway.handleDocumentDeleted(document.id);
    }
    return workspace;
  }
}
