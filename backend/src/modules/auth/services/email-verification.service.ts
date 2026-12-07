import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { MailService } from "../../mail/mail.service";
import { createHash, randomBytes } from "crypto";

@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}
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

    const now = new Date();

    if (!verificationToken || verificationToken.expiresAt <= now) {
      throw new UnauthorizedException("Invalid or expired verification link.");
    }

    await this.prisma.$transaction(async (tx) => {
      // Consume the exact token once.
      const { count } = await tx.emailVerificationToken.deleteMany({
        where: {
          id: verificationToken.id,
          userId: verificationToken.userId,
          tokenHash,
          expiresAt: { gt: now },
        },
      });

      if (count !== 1) {
        throw new UnauthorizedException(
          "Invalid or already used verification link.",
        );
      }

      // Verify the email only if it is not already verified.
      const result = await tx.user.updateMany({
        where: {
          id: verificationToken.userId,
          emailVerified: false,
        },
        data: { emailVerified: true },
      });

      if (result.count !== 1) {
        throw new UnauthorizedException(
          "Invalid or already used verification link.",
        );
      }

      // Remove any other verification tokens for this user.
      await tx.emailVerificationToken.deleteMany({
        where: { userId: verificationToken.userId },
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

  async sendVerificationEmail(email: string, userId: string) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.deleteMany({
        where: { userId },
      });

      await tx.emailVerificationToken.create({
        data: {
          tokenHash,
          userId,
          expiresAt,
        },
      });
    });

    const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    await this.mailService.sendEmailVerificationEmail(email, verificationLink);
  }
}
