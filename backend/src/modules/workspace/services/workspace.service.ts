import { Injectable, NotFoundException } from "@nestjs/common";
import { Role, ActivityType } from "@prisma/client";
import { PrismaService } from "../../../../prisma/prisma.service";
import { DocumentGateway } from "../../documents/document.gateway";

@Injectable()
export class WorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentGateway: DocumentGateway,
  ) {}
  async getWorkspaces(userId: string) {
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
                name: true,
              },
            },
          },
        },
      },
    });
    return workspaces.map((workspace) => {
      const currentMember = workspace.memberships.find(
        (membership) => membership.userId === userId,
      );
      const memberInitials = workspace.memberships.slice(0, 3).map((member) => {
        const words = member.user.name.trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) {
          return "?";
        }
        if (words.length === 1) {
          return words[0].slice(0, 2).toUpperCase();
        }

        return (words[0][0] + words[words.length - 1][0]).toUpperCase();
      });
      return {
        id: workspace.id,
        name: workspace.name,
        icon: workspace.icon,
        createdAt: workspace.createdAt,
        updatedAt: workspace.updatedAt,
        role: currentMember?.role,

        membersCount: workspace._count.memberships,
        documentsCount: workspace._count.documents,
        memberInitials,
      };
    });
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
              select: { name: true },
            },
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException("Workspace not found");
    }

    const memberInitials = workspace.memberships.map((member) => {
      const words = member.user.name.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        return "?";
      }

      if (words.length === 1) {
        return words[0].slice(0, 2).toUpperCase();
      }

      return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    });

    const { memberships, _count, ...workspaceData } = workspace;
    return {
      ...workspaceData,
      membersCount: _count.memberships,
      documentsCount: _count.documents,
      memberInitials,
    };
  }

  async createWorkspace(
    name: string,
    icon: string | undefined,
    userId: string,
  ) {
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
      };
    });
  }

  async updateWorkspace(id: string, name: string) {
    await this.getWorkspace(id);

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
