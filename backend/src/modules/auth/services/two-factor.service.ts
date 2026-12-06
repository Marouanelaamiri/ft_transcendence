import {
	ConflictException,
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { generateSecret, generateURI, verify } from "otplib";
import * as QRCode from "qrcode";
import { SessionSocketsService } from "../session-socket.service";
@Injectable()
export class TwoFactorService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly sessionSockets: SessionSocketsService,
	) { }
	async enableTwoFactor(userId: string) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				email: true,
				twoFactorEnabled: true,
				twoFactorSecret: true,
			},
		});

		if (!user) {
			throw new NotFoundException("User not found.");
		}

		if (user.twoFactorEnabled) {
			throw new ConflictException("2FA is already enabled.");
		}

		if (user.twoFactorSecret) {
			throw new ConflictException(
				"2FA setup is already pending. Verify it or restart setup.",
			);
		}

		// It generates a random secret that will be shared between:
		// - Your backend.
		// - The user's authenticator application
		// - The secret is not the six-digit code.
		//    It is the underlying key used to generate those codes.
		const secret = generateSecret();

		// Uniform Resource Identifier) that contains all the configuration details
		// needed to set up Two-Factor Authentication (2FA) in an authenticator app.
		const uri = generateURI({
			issuer: "ft_transcendence", //Your app or service name shown in the authenticator app.
			label: user.email, // he account identifier (such as a username or email address).
			secret, // The base32-encoded shared secret.
		});

		// converts the URI into a QR code represented as a Data URL
		const qrCode = await QRCode.toDataURL(uri);
		const updated = await this.prisma.user.updateMany({
			where: {
				id: userId,
				twoFactorEnabled: false,
				twoFactorSecret: null,
			},
			data: {
				twoFactorSecret: secret,
			},
		});

		if (updated.count !== 1) {
			throw new ConflictException(
				"2FA setup has already started. Please try again.",
			);
		}

		return {
			qrCode,
			message: "Scan the QR code with your authenticator app.",
		};
	}

	async verifyTwoFactor(userId: string, code: string) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				twoFactorEnabled: true,
				twoFactorSecret: true,
			},
		});

		if (!user) {
			throw new NotFoundException("User not found.");
		}

		if (!user.twoFactorSecret) {
			throw new ConflictException("2FA setup has not been started.");
		}

		if (user.twoFactorEnabled) {
			throw new ConflictException("2FA is already enabled.");
		}

		const result = await verify({
			secret: user.twoFactorSecret,
			token: code,
		});

		if (!result.valid) {
			throw new UnauthorizedException("Invalid verification code.");
		}


		const updated = await this.prisma.user.updateMany({
			where: {
				id: userId,
				twoFactorEnabled: false,
				twoFactorSecret: user.twoFactorSecret,
			},
			data: {
				twoFactorEnabled: true,
			},
		});

		if (updated.count !== 1) {
			throw new ConflictException(
				"2FA setup has already been completed. Please try again.",
			);
		}
		return {
			message: "Two-factor authentication enabled successfully.",
		};
	}

	async disableTwoFactor(userId: string, code: string) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				twoFactorEnabled: true,
				twoFactorSecret: true,
			},
		});

		if (!user) {
			throw new NotFoundException("User not found.");
		}

		if (!user.twoFactorEnabled || !user.twoFactorSecret) {
			throw new ConflictException("2FA is already disabled.");
		}

		const result = await verify({
			secret: user.twoFactorSecret,
			token: code,
		});

		if (!result.valid) {
			throw new UnauthorizedException("Invalid verification code.");
		}

		// Disable 2FA and revoke all active login sessions atomically.
		const sessionIds = await this.prisma.$transaction(async (tx) => {
			// Make sure the account still has the same verified 2FA setup.
			const updated = await tx.user.updateMany({
				where: {
					id: userId,
					twoFactorEnabled: true,
					twoFactorSecret: user.twoFactorSecret,
				},
				data: {
					twoFactorEnabled: false,
					twoFactorSecret: null,
				},
			});

			if (updated.count !== 1) {
				throw new ConflictException(
					"2FA has already been disabled. Please try again.",
				);
			}

			// Collect active session IDs before revoking them.
			const sessions = await tx.authSession.findMany({
				where: {
					userId,
					revokedAt: null,
				},
				select: {
					id: true,
				},
			});

			await tx.authSession.updateMany({
				where: {
					userId,
					revokedAt: null,
				},
				data: {
					revokedAt: new Date(),
				},
			});

			return sessions.map((session) => session.id);
		});

		for (const sid of sessionIds) {
			this.sessionSockets.disconnectSession(sid);
		}

		return {
			message: "Two-factor authentication disabled successfully.",
		};
	}
}
