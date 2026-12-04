import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
  Get,
  Res,
} from "@nestjs/common";

import { AuthService } from "./auth.service";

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

import type { Response } from "express";

@Controller("auth")
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private clearAuthCookie(res: Response) {
    res.clearCookie("access_token", {
      httpOnly: true, // JavaScript cannot read the JWT through document.cookie
      secure: process.env.NODE_ENV === "production", //HTTPS in production; works on local HTTP
      sameSite: "lax", //Provides some protection against cross-site cookie requests.
      path: "/", // Makes the cookie available across the site's paths.
    });
  }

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
      httpOnly: true, // JavaScript cannot read the JWT through document.cookie
      secure: process.env.NODE_ENV === "production", //HTTPS in production; works on local HTTP
      sameSite: "lax", //Provides some protection against cross-site cookie requests.
      path: "/", // Makes the cookie available across the site's paths.
    });

    return { user };
  }

  @UseGuards(JwtAuthGuard)
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser("sid") sid: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(sid);
    this.clearAuthCookie(res);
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
  @HttpCode(HttpStatus.OK)
  verifyTwoFactor(
    @CurrentUser("userId") userId: string,
    @Body() dto: VerifyTwoFactorDto,
  ) {
    return this.authService.verifyTwoFactor(userId, dto.code);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("2fa/disable")
  @HttpCode(HttpStatus.OK)
  async disableTwoFactor(
    @CurrentUser("userId") userId: string,
    @Body() dto: VerifyTwoFactorDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.disableTwoFactor(userId, dto.code);

    this.clearAuthCookie(res);
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("change-password")
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser("userId") userId: string,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.changePassword(
      userId,
      dto.currentPassword,
      dto.newPassword,
    );
    this.clearAuthCookie(res);
    return result;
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
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.resetPassword(
      dto.token,
      dto.newPassword,
    );
    this.clearAuthCookie(res);
    return result;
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
