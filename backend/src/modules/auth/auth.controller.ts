import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
  Get,
  Req,
  Res,
} from "@nestjs/common";

import { AuthService } from "./services/auth.service";

import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { ChangePasswordDto } from "./dto/changePassword.dto";
import { VerifyTwoFactorDto } from "./dto/verifyTwoFactor.dto";
import { ForgotPasswordDto } from "./dto/forgotPassword.dto";
import { ResetPasswordDto } from "./dto/resetPassword.dto";
import { ResendVerificationDto } from "./dto/resend-verification.dto";

import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { SkipThrottle, Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { CurrentUser } from "src/common/decorators/current-user.decorator";
import { VerifyEmailDto } from "./dto/verifyEmail.dto";

import type { CookieOptions, Response, Request } from "express";

@Controller("auth")
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { access_token, user } = await this.authService.login(dto);

    res.cookie("access_token", access_token, {
      httpOnly: true, // JavaScript cannot read the JWT
      secure: true,
      sameSite: "lax", //Good baseline CSRF mitigation
      path: "/", //Cookie available across the app
    });

    return { user };
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      await this.authService.revokeLoginSession(req.cookies?.access_token);
    } finally {
      res.clearCookie("access_token", {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
      });
    }

    return { message: "Logged out successfully." };
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Get("me")
  getMe(@CurrentUser("userId") userId: string) {
    return this.authService.getMe(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("2fa/setup")
  enableTwoFactor(@CurrentUser("userId") userId: string) {
    return this.authService.enableTwoFactor(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("2fa/verify")
  verifyTwoFactor(
    @CurrentUser("userId") userId: string,
    @Body() dto: VerifyTwoFactorDto,
  ) {
    return this.authService.verifyTwoFactor(userId, dto.code);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("2fa/disable")
  disableTwoFactor(
    @CurrentUser("userId") userId: string,
    @Body() dto: VerifyTwoFactorDto,
  ) {
    return this.authService.disableTwoFactor(userId, dto.code);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("change-password")
  changePassword(
    @CurrentUser("userId") userId: string,
    @CurrentUser("sid") currentSessionId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      userId,
      currentSessionId,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post("resend-verification")
  @HttpCode(HttpStatus.OK)
  resendVerification(@Body() dto: ResendVerificationDto) {
    return this.authService.resendVerification(dto.email);
  }
}
