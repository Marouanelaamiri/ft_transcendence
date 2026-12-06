import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "prisma/prisma.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    // The PrismaService is used to validate the session ID and expiry in
    // the JWT payload.
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req) => req?.cookies?.access_token ?? null,
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>("JWT_SECRET"),
    });
  }
  // validate checks the session ID and expiry in the JWT payload against the
  // database to ensure that the session is still valid and has not been revoked
  // or expired. If the session is valid, it returns the user information from the
  // payload. If not, it throws an UnauthorizedException.

  async validate(payload: {
    sub: string;
    email: string;
    sid: string;
    exp: number;
  }) {
    const { sub: userId, email, sid, exp } = payload;

    // 1. Validate JWT payload
    if (
      typeof userId !== "string" ||
      typeof sid !== "string" ||
      !Number.isSafeInteger(exp)
    ) {
      throw new UnauthorizedException({
        code: "INVALID_SESSION",
        message: "Invalid session.",
      });
    }

    // 2. Check whether the user still exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        status: true,
        banReason: true,
        bannedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: "USER_DELETED",
        message: "Your account is no longer available.",
      });
    }

    // 3. Check whether the account is banned
    if (user.status === "BANNED") {
      throw new ForbiddenException({
        code: "USER_BANNED",
        message: "Your account has been suspended.",
        banReason: user.banReason,
        bannedAt: user.bannedAt,
      });
    }
    // CECKE IF USER IS DELETED
    if (user.status !== "ACTIVE") {
      throw new UnauthorizedException({
        code: "USER_DELETED",
        message: "Your account is no longer available.",
      });
    }
    // 4. Check whether the session is still valid
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: sid,
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });

    if (!session) {
      throw new UnauthorizedException({
        code: "INVALID_SESSION",
        message: "Your session is invalid or expired.",
      });
    }

    // 5. Return authenticated user information
    return { userId, email, sid, exp };
  }
}
