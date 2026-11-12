import { Role, ActivityType, InvitationStatus } from "@prisma/client";
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";

@Injectable()
export class InvitationService {
  constructor(private readonly prisma: PrismaService) {}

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
