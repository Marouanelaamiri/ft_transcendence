
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { MailService } from "../../mail/mail.service";
import { SessionSocketsService } from "../../documents/session-socket.service";
import * as argon2 from "argon2";
import { createHash, randomBytes } from "crypto";

@Injectable()
export class PasswordService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly sessionSockets: SessionSocketsService,
  ) {}
  
  async changePassword(
    userId: string,
    currentSessionId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      currentPassword,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException("Current password is incorrect.");
    }

    const newHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    // Update the password and revoke other sessions atomically.
    const revokedSessionIds = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newHash },
      });

      // Invalidate all outstanding password-reset links.
      await tx.passwordResetToken.deleteMany({
        where: { userId },
      });

      // Collect other active sessions before revoking them.
      const sessions = await tx.authSession.findMany({
        where: {
          userId,
          id: { not: currentSessionId },
          revokedAt: null,
        },
        select: { id: true },
      });

      // Revoke every other active session, preserving the current one.
      await tx.authSession.updateMany({
        where: {
          userId,
          id: { not: currentSessionId },
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      return sessions.map((session) => session.id);
    });

    // Disconnect other sessions only after the transaction commits.
    for (const sid of revokedSessionIds) {
      this.sessionSockets.disconnectSession(sid);
    }

    return {
      message:
        "Password updated successfully. Other sessions have been revoked.",
    };
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return {
        message: "If the account exists, a reset link will be generated.",
      };
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    // Replace previous reset links with a new single-use token.
    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });

      await tx.passwordResetToken.create({
        data: {
          tokenHash,
          userId: user.id,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
    });

    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    await this.mailService.sendPasswordResetEmail(user.email, resetLink);

    return {
      message: "If the account exists, a reset link will be generated.",
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
      },
    });

    const now = new Date();

    if (!resetToken || resetToken.expiresAt <= now) {
      throw new UnauthorizedException("Invalid or expired reset link.");
    }

    const newHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    // Consume the reset token, update the password and revoke sessions atomically.
    const revokedSessionIds = await this.prisma.$transaction(async (tx) => {
      // Only one request can successfully consume this token.
      const { count } = await tx.passwordResetToken.deleteMany({
        where: {
          id: resetToken.id,
          userId: resetToken.userId,
          tokenHash,
          expiresAt: { gt: now },
        },
      });

      if (count !== 1) {
        throw new UnauthorizedException("Invalid or expired reset link.");
      }

      // Update the password.
      await tx.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash: newHash },
      });

      // Collect all active sessions before revoking them.
      const sessions = await tx.authSession.findMany({
        where: {
          userId: resetToken.userId,
          revokedAt: null,
        },
        select: { id: true },
      });

      // Delete all remaining password-reset tokens.
      await tx.passwordResetToken.deleteMany({
        where: { userId: resetToken.userId },
      });

      // Revoke every active session.
      await tx.authSession.updateMany({
        where: {
          userId: resetToken.userId,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      return sessions.map((session) => session.id);
    });

    // Disconnect all sessions only after the transaction commits.
    for (const sid of revokedSessionIds) {
      this.sessionSockets.disconnectSession(sid);
    }

    return {
      message: "Password reset successfully. Please sign in again.",
    };
  }
}
