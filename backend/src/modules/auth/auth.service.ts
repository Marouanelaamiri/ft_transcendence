import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { RegisterDto } from "./dto/register.dto";
import * as argon2 from "argon2";
import { LoginDto } from "./dto/login.dto";
import { JwtService } from "@nestjs/jwt";

import { MailService } from "../mail/mail.service";

import { generateSecret, generateURI, verify } from "otplib";
import * as QRCode from "qrcode";
import { createHash, randomBytes } from "crypto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private mailService: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        emailVerified: true,
      },
    });

    if (existingUser) {
      if (!existingUser.emailVerified) {
        return {
          status: "EMAIL_NOT_VERIFIED",
          message:
            "An account with this email already exists but is not verified. Please log in to request a new verification email.",
          email: existingUser.email,
        };
      }

      return {
        status: "EMAIL_ALREADY_VERIFIED",
        message:
          "This email is already registered and verified. You can log in.",
      };
    }

    const hashPassword = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash: hashPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    await this.sendVerificationEmail(user.email, user.id);

    return {
      status: "REGISTRATION_SUCCESS",
      message:
        "Registration successful. Please check your inbox and spam folder for the verification link. You can request another link from the login page.",
      email: user.email,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException("ACCOUNT_NOT_FOUND");
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    if (user.status !== "ACTIVE") {
      throw new UnauthorizedException("Your account is not active.");
    }

    if (!user.emailVerified) {
      throw new ForbiddenException({
        code: "EMAIL_NOT_VERIFIED",
        message: "Please verify your email before logging in.",
        email: user.email,
      });
    }

    if (user.twoFactorEnabled) {
      if (!dto.twoFactorCode || !user.twoFactorSecret) {
        throw new UnauthorizedException(
          "Two-factor authentication code is required.",
        );
      }

      const result = await verify({
        secret: user.twoFactorSecret,
        token: dto.twoFactorCode,
      });

      if (!result.valid) {
        throw new UnauthorizedException(
          "Invalid two-factor authentication code.",
        );
      }
    }

    const session = await this.prisma.authSession.create({
      data: {
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const payload = {
      sub: user.id,
      email: user.email,
      sid: session.id,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        twoFactorEnabled: user.twoFactorEnabled,
        globalRole: user.globalRole,
        status: user.status,
        banReason: user.banReason,
        bannedAt: user.bannedAt,
      },
    };
  }

  async logout(sid: string) {
    await this.prisma.authSession.updateMany({
      where: {
        id: sid,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    return { message: "Logged out successfully." };
  }

  async getMe(userId: string) {
    return await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        twoFactorEnabled: true,
        /// [iaskour]
        globalRole: true,
        status: true,
        banReason: true,
        bannedAt: true,
        /// [end]
      },
    });
  }

  async enableTwoFactor(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        twoFactorEnabled: true,
        twoFactorSecret: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    if (user.twoFactorEnabled) {
      throw new ConflictException("2FA is already enabled.");
    }

    if (user.twoFactorSecret) {
      throw new ConflictException(
        "2FA setup is already pending. Verify it or restart setup.",
      );
    }

    const secret = generateSecret();

    const uri = generateURI({
      issuer: "ft_transcendence",
      label: user.email,
      secret,
    });

    const qrCode = await QRCode.toDataURL(uri);

    const updated = await this.prisma.user.updateMany({
      where: {
        id: userId,
        twoFactorEnabled: false,
        twoFactorSecret: null,
      },
      data: {
        twoFactorSecret: secret,
      },
    });

    if (updated.count !== 1) {
      throw new ConflictException(
        "2FA setup has already started. Please try again.",
      );
    }

    return {
      qrCode,
      message: "Scan the QR code with your authenticator app.",
    };
  }

  async verifyTwoFactor(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        twoFactorSecret: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    if (!user.twoFactorSecret) {
      throw new ConflictException("2FA setup has not been started.");
    }

    if (user.twoFactorEnabled) {
      throw new ConflictException("2FA is already enabled.");
    }

    const result = await verify({
      secret: user.twoFactorSecret,
      token: code,
    });

    if (!result.valid) {
      throw new UnauthorizedException("Invalid verification code.");
    }

    const updated = await this.prisma.user.updateMany({
      where: {
        id: userId,
        twoFactorEnabled: false,
        twoFactorSecret: {
          not: null,
        },
      },
      data: {
        twoFactorEnabled: true,
      },
    });

    if (updated.count !== 1) {
      throw new ConflictException(
        "2FA setup has already been completed. Please try again.",
      );
    }

    return {
      message: "Two-factor authentication enabled successfully.",
    };
  }

  async disableTwoFactor(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        twoFactorSecret: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new ConflictException("2FA is already disabled.");
    }

    const result = await verify({
      secret: user.twoFactorSecret,
      token: code,
    });

    if (!result.valid) {
      throw new UnauthorizedException("Invalid verification code.");
    }

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: userId,
          twoFactorEnabled: true,
          twoFactorSecret: {
            not: null,
          },
        },
        data: {
          twoFactorEnabled: false,
          twoFactorSecret: null,
        },
      });

      if (updated.count !== 1) {
        throw new ConflictException(
          "2FA has already been disabled. Please try again.",
        );
      }

      await tx.authSession.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    });

    return {
      message:
        "Two-factor authentication disabled successfully. Please log in again.",
    };
  }

  async changePassword(
    userId: string,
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

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newHash },
      });

      await tx.authSession.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    });

    return { message: "Password updated successfully." };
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

    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    await this.prisma.passwordResetToken.create({
      data: {
        tokenHash,
        userId: user.id,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    // console.log("Password reset link:", resetLink);
    await this.mailService.sendPasswordResetEmail(user.email, resetLink);

    return {
      message: "If the account exists, a reset link will be generated.",
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const newHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.$transaction(async (tx) => {
      const resetToken = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          userId: true,
        },
      });

      if (!resetToken) {
        throw new UnauthorizedException("Invalid or expired reset link.");
      }

      // Consume the token only if it hasn't expired or already been used.
      const consumed = await tx.passwordResetToken.deleteMany({
        where: {
          id: resetToken.id,
          expiresAt: {
            gt: new Date(),
          },
        },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException("Invalid or expired reset link.");
      }

      // Update the password.
      await tx.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash: newHash },
      });

      // Invalidate any other reset tokens.
      await tx.passwordResetToken.deleteMany({
        where: { userId: resetToken.userId },
      });

      // Revoke all active sessions.
      await tx.authSession.updateMany({
        where: {
          userId: resetToken.userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    });

    return {
      message: "Password reset successfully.",
    };
  }

  async verifyEmail(token: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");

    await this.prisma.$transaction(async (tx) => {
      const verificationToken = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          userId: true,
        },
      });

      if (!verificationToken) {
        throw new UnauthorizedException(
          "Invalid or expired verification link.",
        );
      }

      const consumed = await tx.emailVerificationToken.deleteMany({
        where: {
          id: verificationToken.id,
          expiresAt: { gt: new Date() },
        },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException(
          "Invalid or expired verification link.",
        );
      }

      const updatedUser = await tx.user.updateMany({
        where: {
          id: verificationToken.userId,
          emailVerified: false,
        },
        data: {
          emailVerified: true,
        },
      });

      if (updatedUser.count !== 1) {
        throw new UnauthorizedException(
          "Invalid or already used verification link.",
        );
      }

      await tx.emailVerificationToken.deleteMany({
        where: {
          userId: verificationToken.userId,
        },
      });
    });

    return {
      message: "Email verified successfully. You can now log in.",
    };
  }

  async resendVerification(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        emailVerified: true,
      },
    });

    if (user && !user.emailVerified) {
      await this.sendVerificationEmail(user.email, user.id);
    }

    return {
      message:
        "If the account exists and is not verified, a verification email has been sent.",
    };
  }

  private async sendVerificationEmail(email: string, userId: string) {
    const token = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256").update(token).digest("hex");

    await this.prisma.$transaction(async (tx) => {
      // Invalidate previous verification tokens.
      await tx.emailVerificationToken.deleteMany({
        where: { userId },
      });

      // Create the new verification token.
      await tx.emailVerificationToken.create({
        data: {
          tokenHash,
          userId,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
    });

    const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    await this.mailService.sendEmailVerificationEmail(email, verificationLink);
  }
}
