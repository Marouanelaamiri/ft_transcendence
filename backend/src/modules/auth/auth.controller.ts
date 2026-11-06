import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
  Get,
} from "@nestjs/common";

import { AuthService } from "./auth.service";

import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { ChangePasswordDto } from "./dto/changePassword.dto";
import { VerifyTwoFactorDto } from "./dto/verifyTwoFactor.dto";
import { ForgotPasswordDto } from "./dto/forgotPassword.dto";
import { ResetPasswordDto } from "./dto/resetPassword.dto";

import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import type { Request } from "express";
import { SkipThrottle, Throttle, ThrottlerGuard } from "@nestjs/throttler";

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
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Get("me")
  getMe(@Req() req: Request) {
    const user = req.user as { userId: string };
    return this.authService.getMe(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("2fa/setup")
  enableTwoFactor(@Req() req: Request) {
    const user = req.user as { userId: string };
    return this.authService.enableTwoFactor(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("2fa/verify")
  verifyTwoFactor(@Req() req: Request, @Body() dto: VerifyTwoFactorDto) {
    const user = req.user as { userId: string };
    return this.authService.verifyTwoFactor(user.userId, dto.code);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("2fa/disable")
  disableTwoFactor(@Req() req: Request, @Body() dto: VerifyTwoFactorDto) {
    const user = req.user as { userId: string };
    return this.authService.disableTwoFactor(user.userId, dto.code);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("change-password")
  changePassword(@Req() req: Request, @Body() dto: ChangePasswordDto) {
    const user = req.user as { userId: string };

    return this.authService.changePassword(
      user.userId,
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
}
