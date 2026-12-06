import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { JwtService } from "@nestjs/jwt";
import { RegisterDto } from "../dto/register.dto";
import { LoginDto } from "../dto/login.dto";
import * as argon2 from "argon2";
import { verify } from "otplib";
import { SessionSocketsService } from "../session-socket.service";
import { EmailVerificationService } from "./email-verification.service";

@Injectable()
export class AuthAccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly sessionSockets: SessionSocketsService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  //added by malaamir for revoking login session
  async revokeLoginSession(token?: string): Promise<void> {
    if (!token) return;

    let identity: { userId?: unknown; sid?: unknown };
    try {
      identity = await this.jwtService.verifyAsync(token);
    } catch {
      return;
    }

    const { userId, sid } = identity;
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
        await this.emailVerificationService.sendVerificationEmail(
          existingUser.email,
          existingUser.id,
        );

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

    await this.emailVerificationService.sendVerificationEmail(
      user.email,
      user.id,
    );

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
      userId: user.id,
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
}
