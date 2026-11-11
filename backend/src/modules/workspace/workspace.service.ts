import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { Role, InvitationStatus, ActivityType } from "@prisma/client";
import { PrismaService } from "../../../prisma/prisma.service";
import { randomUUID } from "crypto";
import { DocumentGateway } from "../documents/document.gateway";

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
          return words[0][0].slice(0, 2).toUpperCase();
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
      if (words.length > 1) {
        return (words[0][0] + words[words.length - 1][0]).toUpperCase();
      }
      return words[0][0].slice(0, 2).toUpperCase();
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

    return this.prisma.$transaction(async (tx) => {
      //  Delete all memberships associated with the workspace
      await tx.message.deleteMany({
        where: {
          workspaceId: id,
        },
      });
      await tx.document.deleteMany({
        where: {
          workspaceId: id,
        },
      });
      return tx.workspace.delete({
        where: {
          id,
        },
      });
    });
  }

  async getMemebers(workspaceId: string) {
    return this.prisma.membership.findMany({
      where: {
        workspaceId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            avatarUrl: true,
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
    });

    if (!membership) {
      throw new NotFoundException("Member not found in this workspace");
    }

    if (membership.role === Role.ADMIN) {
      const adminCount = await this.prisma.membership.count({
        where: {
          workspaceId,
          role: Role.ADMIN,
        },
      });
      if (adminCount === 1) {
        throw new BadRequestException("Cannot remove the last workspace admin");
      }
    }

    await this.prisma.$transaction(async (tx)=> {
        const result = await this.prisma.membership.deleteMany({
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

  async changeMemberRole(workspaceId: string, userId: string, role: Role, actorId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException("Member not found in this workspace");
    }
    
    // am adding this check just to not add a new activity if nothing change
    if (membership.role === role) {
        return membership; // No change needed
    }

    if (membership.role === Role.ADMIN && role !== Role.ADMIN) {
      const adminCount = await this.prisma.membership.count({
        where: {
          workspaceId,
          role: Role.ADMIN,
        },
      });
      if (adminCount === 1) {
        throw new BadRequestException(
          "Workspace must have at least one admin",
        );
      }
    }

    return this.prisma.$transaction(async (tx)=> {
        const updatedMember = await  this.prisma.membership.update({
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
    })
  }

  // for invitation and all other staff
  async inviteMember(
    workspaceId: string,
    email: string,
    role: Role,
    actorId: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user) {
      throw new NotFoundException("User does not exit");
    }

    const existingMembership = await this.prisma.membership.findUnique({
      where: {
        userId_workspaceId: {
          userId: user.id,
          workspaceId,
        },
      },
    });
    if (existingMembership) {
      throw new BadRequestException(
        "user is already a member of the workspace [ASKOUR INVITE MEMBER]",
      );
    }

    const existingInvitations = await this.prisma.invitation.findFirst({
      where: {
        workspaceId,
        email,
        status: InvitationStatus.PENDING,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (existingInvitations) {
      throw new BadRequestException(
        "A pending invitation already exists for this user",
      );
    }
    console.log({ workspaceId, email, role });
    return this.prisma.$transaction(async (tx) => {
      const invitation = await this.prisma.invitation.create({
        data: {
          email,
          role,
          workspaceId,
          token: randomUUID(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      await tx.activity.create({
        data: {
          type: ActivityType.MEMBER_INVITED,
          actorId,
          workspaceId,
          metadata: {
            targetUserId: user.id,
            role,
          },
        },
      });
      return invitation;
    });
  }

  private async verifyInvitationRecipient(
    userId: string,
    invitationEmail: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
      },
    });
    if (
      !user ||
      user.email.trim().toLowerCase() !== invitationEmail.trim().toLowerCase()
    ) {
      throw new ForbiddenException(
        "You are not authorized to accept this invitation",
      );
    }
    return user;
  }

  async checkInvitationRecipient(token: string, userId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
    });
    if (!invitation) {
      throw new NotFoundException("Invitation not found");
    }

    await this.verifyInvitationRecipient(userId, invitation.email);

    return { isRecipient: true };
  }

  async acceptInvitation(token: string, userId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: {
        token,
      },
    });

    if (!invitation) {
      throw new NotFoundException("Invitation not found");
    }

    await this.verifyInvitationRecipient(userId, invitation.email);

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException("Invitation is no longer pending");
    }

    if (invitation.expiresAt < new Date()) {
      await this.prisma.invitation.updateMany({
        where: {
          id: invitation.id,
          status: InvitationStatus.PENDING,
        },
        data: {
          status: InvitationStatus.EXPIRED,
        },
      });
      throw new BadRequestException("Inviation has expired");
    }
    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.invitation.updateMany({
        where: {
          id: invitation.id,
          status: InvitationStatus.PENDING,
          expiresAt: { gt: new Date() },
        },
        data: {
          status: InvitationStatus.ACCEPTED,
        },
      });

      if (claimed.count !== 1) {
        throw new BadRequestException("Invitation is no longer available");
      }

      const membership = await tx.membership.upsert({
        where: {
          userId_workspaceId: {
            userId,
            workspaceId: invitation.workspaceId,
          },
        },
        update: {
          role: invitation.role,
        },
        create: {
          userId,
          workspaceId: invitation.workspaceId,
          role: invitation.role,
        },
      });
      return {
        membership,
        invitation: {
          ...invitation,
          status: InvitationStatus.ACCEPTED,
        },
      };
    });
  }

  async declineInvitation(token: string, userId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
    });
    if (!invitation) {
      throw new NotFoundException("Invitations not found");
    }

    await this.verifyInvitationRecipient(userId, invitation.email);

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException("Invitation is no longer pending");
    }

    if (invitation.expiresAt <= new Date()) {
      await this.prisma.invitation.updateMany({
        where: {
          id: invitation.id,
          status: InvitationStatus.PENDING,
        },
        data: {
          status: InvitationStatus.EXPIRED,
        },
      });
      throw new BadRequestException("Invitation has expired");
    }

    const result = await this.prisma.invitation.updateMany({
      where: {
        id: invitation.id,
        status: InvitationStatus.PENDING,
        expiresAt: { gt: new Date() },
      },
      data: {
        status: InvitationStatus.REJECTED,
      },
    });

    if (result.count !== 1) {
      throw new BadRequestException("Invitation is no longer available");
    }
    return { message: "Invitation declined successfully" };
  }

  async getInvitationPreview(token: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
      select: {
        status: true,
        role: true,
        expiresAt: true,
        workspace: {
          select: {
            name: true,
          },
        },
      },
    });
    if (!invitation) {
      throw new NotFoundException("Invitation not found");
    }
    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException("Invitation is no longer available");
    }
    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException("Invitation has expired");
    }
    return {
      workspaceName: invitation.workspace.name,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    };
  }

  async getPendingInvitations(workspaceId: string) {
    await this.prisma.invitation.updateMany({
      where: {
        workspaceId,
        status: InvitationStatus.PENDING,
        expiresAt: {
          lt: new Date(),
        },
      },
      data: {
        status: InvitationStatus.EXPIRED,
      },
    });

    return await this.prisma.invitation.findMany({
      where: {
        workspaceId,
        status: InvitationStatus.PENDING,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async cancelInvitation(workspaceId: string, invitationId: string) {
    const invitation = await this.prisma.invitation.findFirst({
      where: {
        id: invitationId,
        workspaceId,
      },
    });
    if (!invitation) {
      throw new NotFoundException("invitation not found");
    }
    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException("only pending invitaions can be canceled");
    }

    return this.prisma.invitation.update({
      where: {
        id: invitation.id,
      },
      data: {
        status: InvitationStatus.REJECTED,
      },
    });
  }
}
