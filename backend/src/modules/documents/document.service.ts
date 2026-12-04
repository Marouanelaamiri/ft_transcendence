import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { UserPresence } from '../../../../shared/types/shared-websocket-types';
import { ActivityType, type Document } from '@prisma/client';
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
		user: Pick<UserPresence, 'userId' | 'username' | 'avatarUrl'>,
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
				avatarUrl: user.avatarUrl,
			});
		} else {
			existingUser.username = user.username;
			existingUser.avatarUrl = user.avatarUrl;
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
				workspaceId: workspaceId,
			},
			select: {
				id: true,
				title: true,
				workspaceId: true,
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
		return this.prisma.$transaction(async (tx) => {
			const document = await tx.document.create({
				data: {
					title: title.trim(),
					content: '',
					workspaceId: workspaceId,
					authorId: userId,
				},
			});

			await tx.activity.create({
				data: {
					type: ActivityType.DOCUMENT_CREATED,
					actorId: userId,
					workspaceId: document.workspaceId,
					documentId: document.id,
					metadata: {
						documentTitle: document.title,
					},
				},
			});

			return document;
		});
	}
	async deleteDocument(documentId: string) {
		return this.prisma.document.delete({
			where: {
				id: documentId,
			},
		});
	}
	async updateDocumentText(
		documentId: string,
		content: string,
		actorId: string,
		activityId: string,
		version: number,
	) {
		return this.prisma.$transaction(async (tx) => {
			// A previous attempt may have committed before its response was lost.
			const recorded = await tx.activity.findUnique({
				where: { id: activityId },
				select: { id: true },
			});

			if (recorded) return; 

			const document = await tx.document.update({
				where: { id: documentId },
				data: { content, contentVersion: version },
			});

			const revision = await tx.documentRevision.create({
				data: { documentId, content },
			});

			await tx.activity.create({
				data: {
					id: activityId,
					type: ActivityType.DOCUMENT_EDITED,
					actorId,
					workspaceId: document.workspaceId,
					documentId: document.id,
					metadata: {
						revisionId: revision.id,
						contentLength: content.length,
					},
				},
			});
		});
	}

	async updateDocumentTitle(
		documentId: string,
		title: string,
		actorId: string,
	) {
		return this.prisma.$transaction(async (tx) => {
			// Keep the previous title consistent during concurrent renames.
			const [previous] = await tx.$queryRaw<Document[]>`
      SELECT * FROM "Document"
      WHERE "id" = ${documentId}
      FOR UPDATE
    `;

			if (!previous) {
				throw new NotFoundException(
					`Document ${documentId} not found`,
				);
			}

			const newTitle = title.trim();

			if (previous.title === newTitle) {
				return previous;
			}

			const document = await tx.document.update({
				where: { id: documentId },
				data: { title: newTitle },
			});

			await tx.activity.create({
				data: {
					type: ActivityType.DOCUMENT_RENAMED,
					actorId,
					workspaceId: document.workspaceId,
					documentId: document.id,
					metadata: {
						oldTitle: previous.title,
						newTitle: document.title,
					},
				},
			});

			return document;
		});
	}
}