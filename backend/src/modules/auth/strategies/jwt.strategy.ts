import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from 'prisma/prisma.service';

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
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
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

    if (
      typeof userId !== 'string' ||
      typeof sid !== 'string' ||
      !Number.isSafeInteger(exp)
    ) {
      throw new UnauthorizedException('Invalid session.');
    }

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
      throw new UnauthorizedException('Invalid or expired session.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { status: true },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Your account is not active.');
    }

    return { userId, email, sid, exp };
  }
}
