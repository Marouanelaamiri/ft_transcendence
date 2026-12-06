import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ActivityType,
  AdminAction,
  AdminTargetType,
  GlobalRole,
  Prisma,
  Role,
  UserStatus,
  WorkspaceStatus,
} from "@prisma/client";
import { DocumentGateway } from "../documents/document.gateway";
import { PrismaService } from "prisma/prisma.service";
import { randomBytes } from "crypto";
import * as argon2 from "argon2";
import { unlink } from "node:fs/promises";
import { join } from "node:path";

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentGateway: DocumentGateway,
  ) {}

  async getUsers() {
    return await this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        emailVerified: true,
        globalRole: true,
        status: true,
        banReason: true,
        bannedAt: true,
      },
      orderBy: {
        name: "asc",
      },
    });
  }

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        emailVerified: true,
        globalRole: true,
        status: true,
        banReason: true,
        bannedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async banUser(actorId: string, userId: string, reason: string) {
    const banReason = reason.trim();

    if (!banReason) {
      throw new BadRequestException("Ban reason is required");
    }

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          id: true,
          name: true,
          globalRole: true,
          status: true,
        },
      });

      if (!user) {
        throw new NotFoundException("User not found");
      }

      if (user.globalRole === GlobalRole.SUPER_ADMIN) {
        throw new ForbiddenException("Cannot ban the Super Admin");
      }

      if (user.status === UserStatus.BANNED) {
        throw new ConflictException("User is already banned");
      }

      const result = await tx.user.updateMany({
        where: {
          id: userId,
          globalRole: GlobalRole.USER,
          status: UserStatus.ACTIVE,
        },
        data: {
          status: UserStatus.BANNED,
          banReason: banReason,
          bannedAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new ConflictException("User status has changed");
      }

      //aykassim : revoke all sessionId for the baneduser
      await tx.authSession.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
      ///

      await tx.adminAuditLog.create({
        data: {
          adminId: actorId,
          action: AdminAction.USER_BANNED,
          targetType: AdminTargetType.USER,
          targetId: user.id,
          targetName: user.name,
          reason: banReason,
        },
      });

      return {
        message: "User banned successfully",
      };
    });
  }

  async unBanUser(actorId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          id: true,
          name: true,
          globalRole: true,
          status: true,
        },
      });

      if (!user) {
        throw new NotFoundException("User not found");
      }

      if (user.globalRole === GlobalRole.SUPER_ADMIN) {
        throw new ForbiddenException("Cannot modify the Super Admin status");
      }

      if (user.status === UserStatus.ACTIVE) {
        throw new ConflictException("User is already active");
      }

      const result = await tx.user.updateMany({
        where: {
          id: userId,
          globalRole: GlobalRole.USER,
          status: UserStatus.BANNED,
        },
        data: {
          status: UserStatus.ACTIVE,
          banReason: null,
          bannedAt: null,
        },
      });

      if (result.count !== 1) {
        throw new ConflictException("User status has changed");
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: actorId,
          action: AdminAction.USER_UNBANNED,
          targetType: AdminTargetType.USER,
          targetId: user.id,
          targetName: user.name,
        },
      });

      return {
        message: "User unbanned successfully",
      };
    });
  }

  async getWorkspaces() {
    const workspaces = await this.prisma.workspace.findMany({
      select: {
        id: true,
        name: true,
        icon: true,
        status: true,
        suspensionReason: true,
        suspendedAt: true,
        createdAt: true,
        updatedAt: true,
        memberships: {
          where: {
            role: Role.ADMIN,
            user: {
              status: UserStatus.ACTIVE,
            },
          },
          select: {
            id: true,
          },
          take: 1,
        },
        _count: {
          select: {
            memberships: true,
            documents: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return workspaces.map((workspace) => {
      const { memberships, ...workspaceData } = workspace;

      return {
        ...workspaceData,
        isUnmanaged: memberships.length === 0,
      };
    });
  }

  async getWorkspaceById(workspaceId: string) {
    const workspace = await this.prisma.workspace.findUnique({
      where: {
        id: workspaceId,
      },
      select: {
        id: true,
        name: true,
        icon: true,
        status: true,
        suspensionReason: true,
        suspendedAt: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            memberships: true,
            documents: true,
          },
        },
        memberships: {
          select: {
            id: true,
            role: true,
            createdAt: true,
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
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });
    if (!workspace) {
      throw new NotFoundException("Workspace not found");
    }
    return {
      ...workspace,
      isUnmanaged: !workspace.memberships.some(
        (member) =>
          member.role === Role.ADMIN &&
          member.user.status === UserStatus.ACTIVE,
      ),
    };
  }

  async changeMemberRole(
    workspaceId: string,
    userId: string,
    role: Role,
    actorId: string,
  ) {
    try {
      return this.prisma.$transaction(
        async (tx) => {
          const membership = await tx.membership.findUnique({
            where: {
              userId_workspaceId: {
                userId,
                workspaceId,
              },
            },
            include: {
              user: {
                select: {
                  name: true,
                  status: true,
                },
              },
              workspace: {
                select: {
                  name: true,
                },
              },
            },
          });
          if (!membership) {
            throw new NotFoundException("Member not found in this workspace");
          }
          if (membership.user.status !== UserStatus.ACTIVE) {
            throw new BadRequestException(
              "Cannot change the role of inActive User",
            );
          }
          if (membership.role === role) {
            return {
              message: "Role is already assigned",
            };
          }

          if (membership.role === Role.ADMIN && role !== Role.ADMIN) {
            const adminCount = await tx.membership.count({
              where: {
                workspaceId,
                role: Role.ADMIN,
                user: {
                  status: UserStatus.ACTIVE,
                },
              },
            });
            if (adminCount <= 1) {
              throw new BadRequestException(
                "Workspace must have at least one active admin",
              );
            }
          }
          await tx.membership.update({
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

          await tx.adminAuditLog.create({
            data: {
              adminId: actorId,
              action: AdminAction.MEMBER_ROLE_UPDATED,
              targetType: AdminTargetType.USER,
              targetId: userId,
              targetName: membership.user.name,
              reason: `Role changed from ${membership.role} to ${role} in workspace ${membership.workspace.name} (${workspaceId})`,
            },
          });

          return {
            message: "Member role updated successfully",
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      //// this check is to handle the concurant : if use try remove each other at the same tiem
      /// instead of showing internal service and gonna show this this clear msg
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "Workspace membership has changed, Please try again.",
        );
      }
      throw error;
    }
  }

  async suspendWorkspace(actorId: string, workspaceId: string, reason: string) {
    const suspensionReason = reason.trim();

    if (!suspensionReason) {
      throw new BadRequestException("Suspension reason is required");
    }

    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUnique({
        where: {
          id: workspaceId,
        },
        select: {
          id: true,
          name: true,
          status: true,
        },
      });
      if (!workspace) {
        throw new NotFoundException("Workspace not found");
      }
      if (workspace.status === WorkspaceStatus.SUSPENDED) {
        throw new ConflictException("Workspace is already suspended");
      }
      const result = await tx.workspace.updateMany({
        where: {
          id: workspaceId,
          status: WorkspaceStatus.ACTIVE,
        },
        data: {
          status: WorkspaceStatus.SUSPENDED,
          suspensionReason,
          suspendedAt: new Date(),
        },
      });
      if (result.count !== 1) {
        throw new ConflictException("Workspace status has changed");
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: actorId,
          action: AdminAction.WORKSPACE_SUSPENDED,
          targetType: AdminTargetType.WORKSPACE,
          targetId: workspace.id,
          targetName: workspace.name,
          reason: suspensionReason,
        },
      });
      return {
        message: "Workspace suspended successfully",
      };
    });
  }

  async restoreWorkspace(actorId: string, workspaceId: string) {
    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUnique({
        where: {
          id: workspaceId,
        },
        select: {
          id: true,
          name: true,
          status: true,
        },
      });

      if (!workspace) {
        throw new NotFoundException("Workspace not found");
      }
      if (workspace.status === WorkspaceStatus.ACTIVE) {
        throw new ConflictException("Workspace is already active");
      }
      const result = await tx.workspace.updateMany({
        where: {
          id: workspaceId,
          status: WorkspaceStatus.SUSPENDED,
        },
        data: {
          status: WorkspaceStatus.ACTIVE,
          suspensionReason: null,
          suspendedAt: null,
        },
      });

      if (result.count !== 1) {
        throw new ConflictException("Workspace status has changed");
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: actorId,
          action: AdminAction.WORKSPACE_RESTORED,
          targetType: AdminTargetType.WORKSPACE,
          targetId: workspace.id,
          targetName: workspace.name,
        },
      });

      return {
        message: "Workspace restored successfully",
      };
    });
  }

  async deleteWorkspace(actorId: string, workspaceId: string) {
    const deletedDocuments = await this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUnique({
        where: {
          id: workspaceId,
        },
        select: {
          id: true,
          name: true,
        },
      });

      if (!workspace) {
        throw new NotFoundException("Workspace not found");
      }

      /// malaamir
      const documents = await tx.$queryRaw<{ id: string }[]>`
        DELETE FROM "Document" WHERE "workspaceId" = ${workspaceId} RETURNING "id"
      `;

      await tx.workspace.delete({
        where: {
          id: workspaceId,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId: actorId,
          action: AdminAction.WORKSPACE_DELETED,
          targetType: AdminTargetType.WORKSPACE,
          targetId: workspace.id,
          targetName: workspace.name,
        },
      });
      return documents;
    });

    // Notify editors after the delete and audit log have both committed.
    for (const document of deletedDocuments) {
      this.documentGateway.handleDocumentDeleted(document.id);
    }

    return { message: "Workspace deleted successfully" };
  }

  async getAuditLogs() {
    return await this.prisma.adminAuditLog.findMany({
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        targetName: true,
        reason: true,
        createAt: true,
        admin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createAt: "desc",
      },
    });
  }

  // async deleteUser(actorId: string, userId: string) {
  //   const passwordHash = await argon2.hash(randomBytes(32).toString("hex"));
  //   return this.prisma.$transaction(async (tx) => {
  //     const user = await this.prisma.user.findUnique({
  //       where: { id: userId },
  //       select: {
  //         id: true,
  //         name: true,
  //         email: true,
  //         status: true,
  //         globalRole: true,
  //       },
  //     });

  //     if (!user) {
  //       throw new NotFoundException("User not found");
  //     }

  //     if (user.globalRole === GlobalRole.SUPER_ADMIN) {
  //       throw new ForbiddenException("Cannot delete the Super Admin");
  //     }

  //     if (user.status === UserStatus.DELETED) {
  //       throw new ConflictException("User is already deleted");
  //     }

  //     const result = await tx.user.updateMany({
  //       where: {
  //         id: userId,
  //         globalRole: GlobalRole.USER,
  //         status: {
  //           in: [UserStatus.ACTIVE, UserStatus.BANNED],
  //         },
  //       },
  //       data: {
  //         name: "Deleted User",
  //         email: `deleted-${userId}@deleted.invalid`,
  //         passwordHash,
  //         emailVerified: false,
  //         avatarUrl: null,
  //         twoFactorEnabled: false,
  //         twoFactorSecret: null,
  //         status: UserStatus.DELETED,
  //         banReason: null,
  //         bannedAt: null,
  //         deletedAt: new Date(),
  //       },
  //     });
  //     if (result.count !== 1) {
  //       throw new ConflictException("User status has changed");
  //     }

  //     await tx.membership.deleteMany({
  //       where: { userId },
  //     });

  //     await tx.passwordResetToken.deleteMany({
  //       where: { userId },
  //     });

  //     await tx.emailVerificationToken.deleteMany({
  //       where: { userId },
  //     });

  //     await tx.friendRequest.deleteMany({
  //       where: {
  //         OR: [{ senderId: userId }, { receiverId: userId }],
  //       },
  //     });

  //     await tx.friendship.deleteMany({
  //       where: {
  //         OR: [{ userAId: userId }, { userBId: userId }],
  //       },
  //     });

  //     await tx.notification.deleteMany({
  //       where: {
  //         OR: [{ userId }, { actorId: userId }],
  //       },
  //     });

  //     await tx.invitation.deleteMany({
  //       where: { email: user.email },
  //     });

  //     await tx.adminAuditLog.create({
  //       data: {
  //         adminId: actorId,
  //         action: AdminAction.USER_DELETED,
  //         targetType: AdminTargetType.USER,
  //         targetId: user.id,
  //         targetName: "Deleted User",
  //       },
  //     });

  //     return {
  //       message: "User deleted successfully",
  //     };
  //   });
  // }

  async deleteUser(actorId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          globalRole: true,
          avatarUrl: true,
        },
      });

      if (!user) {
        throw new NotFoundException("User not found");
      }

      if (user.globalRole === GlobalRole.SUPER_ADMIN) {
        throw new ForbiddenException("Cannot delete the Super Admin");
      }

      await tx.deletedUser.create({
        data: {
          userId: user.id,
        },
      });

      // Remove invitations addressed to this user.
      await tx.invitation.deleteMany({
        where: { email: user.email },
      });

      // Remove notifications triggered by this user.
      await tx.notification.deleteMany({
        where: { actorId: userId },
      });

      // Permanently delete the user.
      const result = await tx.user.deleteMany({
        where: {
          id: userId,
          globalRole: GlobalRole.USER,
        },
      });

      if (result.count !== 1) {
        throw new ConflictException("User status has changed");
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: actorId,
          action: AdminAction.USER_DELETED,
          targetType: AdminTargetType.USER,
          targetId: user.id,
          targetName: "Deleted User",
        },
      });

      // aykassim: delete avatar from volume
      if (user.avatarUrl) {
        const avatarPath = join(
          process.cwd(),
          "uploads",
          "avatars",
          user.avatarUrl,
        );

        await unlink(avatarPath).catch((error: NodeJS.ErrnoException) => {
          if (error.code !== "ENOENT") {
            throw error;
          }
        });
      }
      // end

      return {
        message: "User deleted successfully",
      };
    });
  }
}
