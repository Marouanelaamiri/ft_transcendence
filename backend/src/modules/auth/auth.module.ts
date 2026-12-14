import { Module } from "@nestjs/common";
import { PrismaModule } from "prisma/prisma.module";
import { JwtModule } from "@nestjs/jwt";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { ThrottlerModule } from "@nestjs/throttler";

import { SessionSocketsService } from "../documents/session-socket.service";

import { AuthController } from "./auth.controller";
import { MailModule } from "../mail/mail.module";

import { AuthService } from "./services/auth.service";
import { AuthAccountService } from "./services/auth-account.service";
import { TwoFactorService } from "./services/two-factor.service";
import { PasswordService } from "./services/password.service";
import { EmailVerificationService } from "./services/email-verification.service";

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>("JWT_SECRET"),
        signOptions: { expiresIn: "7d" },
      }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
    MailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthAccountService,
    TwoFactorService,
    PasswordService,
    EmailVerificationService,
    JwtStrategy,
    SessionSocketsService,
  ],
  exports: [SessionSocketsService],
})
export class AuthModule {}
