import { Injectable } from "@nestjs/common";
import { text } from "node:stream/consumers";
import { from } from "node:stream/iter";
import * as nodemailer from "nodemailer";
import { Subject } from "rxjs";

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

  async sendEmailVerificationEmail(email: string, verificationLink: string) {
    const info = await this.transporter.sendMail({
      from: process.env.MAIL_FROM || "DocFlow <onboarding@resend.dev>",
      to: email,
      subject: "Verify your DocFlow email",
      text: `Welcome to DocFlow!

Please verify your email by opening this link:
${verificationLink}

This link expires in 24 hours.

If you did not create this account, ignore this email.`,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 30px; color: #192029;">
        <h2>Welcome to DocFlow!</h2>
        <p>Please verify your email address to activate your account.</p>
        <a href="${verificationLink}"
          style="display: inline-block; padding: 14px 24px; background: #7048ff; color: white; text-decoration: none; border-radius: 8px;">
          Verify email
        </a>
        <p>This link expires in 24 hours.</p>
        <p>If you did not create this account, ignore this email.</p>
      </div>
    `,
    });

    console.log("Email verification sent:", info.messageId);
  }

  async sendWorkspaceInvitationEmail(email: string, invitationLink: string){
    const info = await this.transporter.sendMail({
        from: process.env.MAIL_FROM || "DocFlow <onboarding@resend.dev>",
      to: email,
      subject: "You've been invited to Docflow workspace",
      text: `You've been invited to join a workspace on Docflow.
      
      Open this link to view your invitations: ${invitationLink}
      
      this invitation expires in 24 hours.
      
      if you were not expecting this invitation, ignore this email.`,
       html: `
      <div style="font-family: Arial, sans-serif;
                  max-width: 520px;
                  margin: auto;
                  padding: 30px;
                  color: #192029;">

        <h2>You're invited to DocFlow!</h2>

        <p>
          You've been invited to join a workspace
          and collaborate with your team.
        </p>

        <a href="${invitationLink}"
           style="display: inline-block;
                  padding: 14px 24px;
                  background: #7048ff;
                  color: white;
                  text-decoration: none;
                  border-radius: 8px;">
          View invitation
        </a>

        <p>This invitation expires in 24 hours.</p>

        <p>
          If you were not expecting this invitation,
          ignore this email.
        </p>

      </div>
    `,
  });
    
  }
}
