import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { UserPresence } from '../../../shared/types/shared-websocket-types';

@Injectable()
export class DocumentService {
	private roomPresences = new Map<string, UserPresence[]>();

	private clientMap = new Map<
		string,
		{
			documentId: string;
			userId: string;
		}
	>();
	constructor(private readonly prisma: PrismaService) { }
	addClientToRoom(
		documentId: string,
		clientId: string,
		user: Pick<UserPresence, 'userId' | 'username'>,
	) {
		this.clientMap.set(clientId, {
			documentId,
			userId: user.userId,
		});

		const presences =
			this.roomPresences.get(documentId) || [];

		const existingUser = presences.find(
			(presence) => presence.userId === user.userId,
		);

		if (!existingUser) {
			presences.push({
				userId: user.userId,
				username: user.username,
			});
		} else {
			existingUser.username = user.username;
		}

		this.roomPresences.set(documentId, presences);
	}

	getClientSession(clientId: string) {
		return this.clientMap.get(clientId) ?? null;
	}

	removeClient(clientId: string): string | null {
		const clientData = this.clientMap.get(clientId);

		if (!clientData) {
			return null;
		}

		const { documentId, userId } = clientData;

		this.clientMap.delete(clientId);

		const userStillConnected = Array.from(
			this.clientMap.values(),
		).some(
			(client) =>
				client.documentId === documentId &&
				client.userId === userId,
		);

		if (!userStillConnected) {
			const presences =
				this.roomPresences.get(documentId) || [];

			this.roomPresences.set(
				documentId,
				presences.filter(
					(presence) => presence.userId !== userId,
				),
			);
		}

		if (
			this.roomPresences.get(documentId)?.length === 0
		) {
			this.roomPresences.delete(documentId);
		}

		return documentId;
	}

	getRoomPresences(documentId: string): UserPresence[] {
		return this.roomPresences.get(documentId) || [];
	}

	async getDocument(documentId: string) {
		const doc = await this.prisma.document.findUnique({
			where: { id: documentId },
		});
		if (!doc) {
			throw new NotFoundException(`Document ${documentId} not found`);
		}
		return doc;
	}
	async listDocuments(workspaceId: string) {
		return this.prisma.document.findMany({
			where: {
				orgId: workspaceId,
			},
			select: {
				id: true,
				title: true,
				orgId: true,
				updatedAt: true,
			},
			orderBy: {
				updatedAt: 'desc',
			},
		});
	}
	async createDocument(
		workspaceId: string,
		userId: string,
		title: string,
	) {
		return this.prisma.document.create({
			data: {
				title: title.trim(),
				content: '',
				orgId: workspaceId,
				authorId: userId,
			},
		});
	}
	async deleteDocument(documentId: string) {
		return this.prisma.document.delete({
			where: {
				id: documentId,
			},
		});
	}
	async updateDocumentText(documentId: string, content: string) {
		return this.prisma.$transaction([
			this.prisma.document.update({
				where: { id: documentId },
				data: { content },
			}),
			this.prisma.documentRevision.create({
				data: { documentId, content },
			}),
		]);
	}

	async updateDocumentTitle(documentId: string, title: string) {
		return this.prisma.document.update({
			where: { id: documentId },
			data: { title },
		});
	}
}