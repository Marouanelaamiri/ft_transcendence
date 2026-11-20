import { Injectable } from "@nestjs/common";
import * as nodemailer from "nodemailer";

@Injectable()
export class MailService {
  private transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  async sendPasswordResetEmail(email: string, resetLink: string) {
    const info = await this.transporter.sendMail({
      from: process.env.MAIL_FROM || "DocFlow <onboarding@resend.dev>",
      to: email,
      subject: "Reset your DocFlow password",
      text: `You requested a password reset.

Open this link to create a new password:
${resetLink}

This link expires in 15 minutes.

If you did not request this, ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 30px; color: #192029;">
          <h2>Reset your DocFlow password</h2>
          <p>You requested a password reset for your account.</p>
          <p>Click the button below to create a new password:</p>
          <a href="${resetLink}"
            style="display: inline-block; padding: 14px 24px; background: #7048ff; color: white; text-decoration: none; border-radius: 8px;">
            Reset password
          </a>
          <p>This link expires in 15 minutes.</p>
          <p>If you did not request this, ignore this email.</p>
        </div>
      `,
    });

    console.log("Password reset email sent:", info.messageId);
  }
}
