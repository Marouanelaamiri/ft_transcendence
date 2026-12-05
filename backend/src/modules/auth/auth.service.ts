import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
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
import { SessionSocketsService } from "./session-socket.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private mailService: MailService,
    private readonly sessionSockets: SessionSocketsService,
  ) {}

  //added by malaamir for revoking login session
  async revokeLoginSession(token?: string): Promise<void> {
    if (!token) return;

    let identity: { sub?: unknown; sid?: unknown };
    try {
      identity = await this.jwtService.verifyAsync(token);
    } catch {
      return;
    }

    const { sub: userId, sid } = identity;
    if (typeof userId !== "string" || typeof sid !== "string") return;

    await this.prisma.authSession.updateMany({
      where: { id: sid, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    this.sessionSockets.disconnectSession(sid);
  }
  //end

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        emailVerified: true,
      },
    });

    // email already exists
    if (existingUser) {
      // existing account but not verified
      if (!existingUser.emailVerified) {
        await this.sendVerificationEmail(existingUser.email, existingUser.id);

        return {
          status: "EMAIL_NOT_VERIFIED",
          message: "Verification email resent. Please verify your account.",
          email: existingUser.email,
        };
      }

      // existing account and already verified
      return {
        status: "EMAIL_ALREADY_VERIFIED",
        message:
          "This email is already registered and verified. You can log in.",
      };
    }

    // new account craetion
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
        "Registration successful. Please check your email to verify your account.",
      email: user.email,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    if (user.status === "BANNED") {
      throw new ForbiddenException({
        code: "USER_BANNED",
        message: "Your account has been suspended.",
      });
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException(
        "Please verify your email before logging in.",
      );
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

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorSecret: secret,
        twoFactorEnabled: false,
      },
    });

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

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: true,
      },
    });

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

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
      },
    });

    return {
      message: "Two-factor authentication disabled successfully.",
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

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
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

    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
      },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      throw new UnauthorizedException("Invalid or expired reset link.");
    }

    const newHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash: newHash },
      }),
      this.prisma.passwordResetToken.deleteMany({
        where: { userId: resetToken.userId },
      }),
    ]);

    return {
      message: "Password reset successfully.",
    };
  }

  async verifyEmail(token: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const verificationToken =
      await this.prisma.emailVerificationToken.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
        },
      });

    if (!verificationToken || verificationToken.expiresAt < new Date()) {
      throw new UnauthorizedException("Invalid or expired verification link.");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: verificationToken.userId },
      select: { emailVerified: true },
    });

    if (!user || user.emailVerified) {
      throw new UnauthorizedException(
        "Invalid or already used verification link.",
      );
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: verificationToken.userId },
        data: { emailVerified: true },
      }),
      this.prisma.emailVerificationToken.deleteMany({
        where: { userId: verificationToken.userId },
      }),
    ]);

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
      await this.prisma.emailVerificationToken.deleteMany({
        where: { userId: user.id },
      });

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

    await this.prisma.emailVerificationToken.create({
      data: {
        tokenHash,
        userId,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    await this.mailService.sendEmailVerificationEmail(email, verificationLink);
  }
}
