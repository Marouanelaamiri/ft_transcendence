import { Injectable } from "@nestjs/common";
import { RegisterDto } from "../dto/register.dto";
import { LoginDto } from "../dto/login.dto";
import { AuthAccountService } from "./auth-account.service";
import { TwoFactorService } from "./two-factor.service";
import { PasswordService } from "./password.service";
import { EmailVerificationService } from "./email-verification.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly accountService: AuthAccountService,
    private readonly twoFactorService: TwoFactorService,
    private readonly passwordService: PasswordService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  // Account
  revokeLoginSession(token?: string) {
    return this.accountService.revokeLoginSession(token);
  }

  register(dto: RegisterDto) {
    return this.accountService.register(dto);
  }

  login(dto: LoginDto) {
    return this.accountService.login(dto);
  }

  getMe(userId: string) {
    return this.accountService.getMe(userId);
  }

  // Two-factor authentication
  enableTwoFactor(userId: string) {
    return this.twoFactorService.enableTwoFactor(userId);
  }

  verifyTwoFactor(userId: string, code: string) {
    return this.twoFactorService.verifyTwoFactor(userId, code);
  }

  disableTwoFactor(userId: string, code: string) {
    return this.twoFactorService.disableTwoFactor(userId, code);
  }

  // Password
  changePassword(
    userId: string,
    currentSessionId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    return this.passwordService.changePassword(
      userId,
      currentSessionId,
      currentPassword,
      newPassword,
    );
  }

  forgotPassword(email: string) {
    return this.passwordService.forgotPassword(email);
  }

  resetPassword(token: string, newPassword: string) {
    return this.passwordService.resetPassword(token, newPassword);
  }

  // Email verification
  verifyEmail(token: string) {
    return this.emailVerificationService.verifyEmail(token);
  }

  resendVerification(email: string) {
    return this.emailVerificationService.resendVerification(email);
  }
}
