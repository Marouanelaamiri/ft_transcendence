import {
	SubscribeMessage,
	WebSocketGateway,
	WebSocketServer,
	OnGatewayConnection,
	OnGatewayDisconnect,
	ConnectedSocket,
	MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
// Runtime validation rules for joining a document.
import { JoinDocumentDto } from './dto/join-document.dto';
// Runtime validation rules for document edits.
import { DocumentEditDto } from './dto/document-edit.dto';
// Runtime validation rules for renaming a document.
import { RenameDocumentDto } from './dto/rename-document.dto';
// Runtime validation rules for cursor movement.
import { CursorMoveDto } from './dto/cursor-move.dto';
import { DocumentTypingDto } from './dto/document-typing.dto';
// Runtime validation rules for AI prompt requests.
import { AiPromptDto } from './dto/ai-prompt.dto';
import { PermissionsService } from '../permissions/permissions.service';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { ModerationService } from '../ai/moderation.service';
import {
	ClientToServerEvents,
	ServerToClientEvents,
	DocumentEditPayload,
	AIPromptPayload,
	CursorMovePayload,
} from '../../../shared/types/shared-websocket-types';

import { DocumentService } from './document.service';
import { AiService } from '../ai/ai.service';

type DocumentSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type DocumentServer = Server<ClientToServerEvents, ServerToClientEvents>;

// Validate incoming Socket.IO payloads before handlers execute.
// Invalid DTOs produce a built-in WebSocket exception.
@UsePipes(
	new ValidationPipe({
		whitelist: true,
		forbidNonWhitelisted: true,
		transform: true,
		exceptionFactory: () =>
			new WsException('Invalid WebSocket payload'),
	}),
)
@WebSocketGateway({
	cors: {
		origin: [
			'http://localhost:5173',
			'http://localhost:3000',
			'http://localhost:8080',
		],
		credentials: true,
	},
})
export class DocumentGateway
	implements OnGatewayConnection, OnGatewayDisconnect {
	@WebSocketServer()
	server: DocumentServer;

	private aiRateLimitMap = new Map<string, number>();
	// 1. Add map to track pending database writes per document
	private pendingSaves = new Map<string, NodeJS.Timeout>();

	constructor(
		private readonly documentService: DocumentService,
		private readonly aiService: AiService,
		private readonly permissionsService: PermissionsService,
		private readonly moderationService: ModerationService,

	) { }

	handleConnection(client: DocumentSocket) {
		console.log(`Client connected: ${client.id}`);
	}

	handleDisconnect(client: DocumentSocket) {
		console.log(`Client disconnected: ${client.id}`);

		// Clean up the rate limit map memory leak
		this.aiRateLimitMap.delete(client.id);

		const leftRoom = this.documentService.removeClient(client.id);
		if (leftRoom) {
			client.leave(leftRoom);
			this.broadcastPresence(leftRoom);
		}
	}

	@SubscribeMessage('doc:join')
	async handleJoin(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: JoinDocumentDto,
	) {
		const {
			documentId,
			userId,
			username,
		} = payload;

		try {
			// 1. Make sure the document actually exists.
			const currentDoc =
				await this.documentService.getDocument(documentId);

			// 2. TEMPORARY authorization.
			// Once Person 4 auth exists, userId comes from JWT,
			// not from the frontend payload.
			const canRead =
				await this.permissionsService.canReadWorkspace(
					userId,
					currentDoc.orgId,
				);
			const canEdit =
				await this.permissionsService.canEditDocument(
					userId,
					documentId,
				);
			if (!canRead) {
				client.emit('system:error', {
					code: 'UNAUTHORIZED',
					message:
						'You do not have permission to access this document.',
					timestamp: new Date().toISOString(),
				});

				return;
			}

			// 3. Leave previous document only after
			// the new target has been validated.
			const previousRoom =
				this.documentService.removeClient(client.id);

			if (previousRoom) {
				client.leave(previousRoom);
				this.broadcastPresence(previousRoom);
			}

			// 4. Join the validated document.
			client.join(documentId);

			this.documentService.addClientToRoom(
				documentId,
				client.id,
				{
					userId,
					username,
				},
			);

			this.broadcastPresence(documentId);

			// 5. Initial synchronization.
			client.emit('doc:sync', {
				documentId,
				title: currentDoc.title,
				canEdit,
				changes: {
					from: {
						line: 0,
						ch: 0,
					},
					to: {
						line: 0,
						ch: 0,
					},
					text: currentDoc.content.split('\n'),
				},
			});
		} catch (error: unknown) {
			const message =
				error instanceof Error
					? error.message
					: 'Error fetching document';

			client.emit('system:error', {
				code: 'NOT_FOUND',
				message,
				timestamp: new Date().toISOString(),
			});
		}
	}
	@SubscribeMessage('cursor:move')
	handleCursorMove(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: CursorMoveDto,
	) {
		const session =
			this.documentService.getClientSession(client.id);

		if (
			!session ||
			session.documentId !== payload.documentId ||
			!client.rooms.has(payload.documentId)
		) {
			return;
		}

		const presence =
			this.documentService
				.getRoomPresences(payload.documentId)
				.find(
					(user) =>
						user.userId === session.userId,
				);

		if (!presence) {
			return;
		}

		client
			.to(payload.documentId)
			.emit('cursor:sync', {
				userId: session.userId,
				username: presence.username,
				line: payload.line,
				ch: payload.ch,
			});
	}

	@SubscribeMessage('doc:typing')
	handleTyping(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: DocumentTypingDto,
	) {
		const session =
			this.documentService.getClientSession(client.id);

		if (!session || session.documentId !== payload.documentId || !client.rooms.has(payload.documentId)) { return; }

		const presence =
			this.documentService
				.getRoomPresences(payload.documentId)
				.find(
					(user) =>
						user.userId === session.userId,
				);

		if (!presence) {
			return;
		}

		client
			.to(payload.documentId)
			.emit(
				'doc:typing',
				presence.username,
			);
	}

	@SubscribeMessage('doc:leave')
	handleLeave(@ConnectedSocket() client: DocumentSocket) {
		// Authoritative cleanup: clean up whatever room the server registered for this client
		const leftRoom = this.documentService.removeClient(client.id);

		if (leftRoom) {
			client.leave(leftRoom);
			this.broadcastPresence(leftRoom);
		}
	}

	@SubscribeMessage('doc:edit')
	async handleEdit(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: DocumentEditDto,
	) {
		const { documentId, changes } = payload;

		// 1. Get the server-side session for this socket
		const session = this.documentService.getClientSession(client.id);

		// 2. Make sure this socket is actually registered in this document
		if (
			!session ||
			session.documentId !== documentId ||
			!client.rooms.has(documentId)
		) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message: 'Socket is not registered in this document.',
				timestamp: new Date().toISOString(),
			});
			return;
		}

		// 3. Check workspace/document permissions
		const canEdit = await this.permissionsService.canEditDocument(
			session.userId,
			documentId,
		);

		if (!canEdit) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message: 'You do not have permission to edit this document.',
				timestamp: new Date().toISOString(),
			});
			return;
		}

		// 4. Do not trust payload.userId from the frontend.
		// Use the userId stored by the server when this socket joined.
		const safePayload: DocumentEditPayload = {
			...payload,
			userId: session.userId,
		};

		// 5. Broadcast immediately to the other users in the room
		client.to(documentId).emit('doc:sync', safePayload);

		// 6. Save to PostgreSQL after 2 seconds of inactivity
		if (changes?.text) {
			if (this.pendingSaves.has(documentId)) {
				clearTimeout(this.pendingSaves.get(documentId));
			}

			const timeoutId = setTimeout(async () => {
				try {
					await this.documentService.updateDocumentText(
						documentId,
						changes.text.join('\n'),
					);
				} catch (error: unknown) {
					console.error(
						`[DB Save Error] Failed to persist document ${documentId}:`,
						error,
					);
				} finally {
					this.pendingSaves.delete(documentId);
				}
			}, 2000);

			this.pendingSaves.set(documentId, timeoutId);
		}
	}
	@SubscribeMessage('doc:rename')
	async handleRename(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: RenameDocumentDto,
	) {
		const {
			documentId,
			title,
		} = payload;

		const session =
			this.documentService.getClientSession(client.id);

		if (
			!session ||
			session.documentId !== documentId ||
			!client.rooms.has(documentId)
		) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message:
					'Socket is not registered in this document.',
				timestamp: new Date().toISOString(),
			});

			return;
		}

		const canEdit =
			await this.permissionsService.canEditDocument(
				session.userId,
				documentId,
			);

		if (!canEdit) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message:
					'You do not have permission to rename this document.',
				timestamp: new Date().toISOString(),
			});

			return;
		}

		try {
			// Save first.
			await this.documentService.updateDocumentTitle(
				documentId,
				title,
			);

			// Broadcast only after persistence succeeds.
			client
				.to(documentId)
				.emit('doc:rename', title);
		} catch (error: unknown) {
			const message =
				error instanceof Error
					? error.message
					: 'Failed to rename document';

			client.emit('system:error', {
				code: 'SYSTEM_ERROR',
				message,
				timestamp: new Date().toISOString(),
			});
		}
	}

	@SubscribeMessage('ai:prompt')
	async handleAiPrompt(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: AiPromptDto,
	) {
		const { documentId, prompt } = payload;

		// 1. Get the server-side session for this socket
		const session = this.documentService.getClientSession(client.id);

		// 2. Make sure the socket is actually registered in this document
		if (
			!session ||
			session.documentId !== documentId ||
			!client.rooms.has(documentId)
		) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message: 'Socket is not registered in this document.',
				timestamp: new Date().toISOString(),
			});
			return;
		}

		// 3. Check whether this user is allowed to access the document
		const canRead = await this.permissionsService.canReadDocument(
			session.userId,
			documentId,
		);

		if (!canRead) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message: 'You do not have permission to use AI for this document.',
				timestamp: new Date().toISOString(),
			});
			return;
		}

		// 4. Rate limiting check
		// One AI request every 5 seconds per socket
		const now = Date.now();
		const lastRequestTime = this.aiRateLimitMap.get(client.id) || 0;

		if (now - lastRequestTime < 5000) {
			client.emit('system:error', {
				code: 'RATE_LIMIT_EXCEEDED',
				message: 'Please wait 5 seconds before sending another AI request.',
				timestamp: new Date().toISOString(),
			});
			return;
		}

		// Only start the cooldown after authorization passed
		this.aiRateLimitMap.set(client.id, now);
		// 5. Moderate only sidebar questions.
		if (payload.mode === 'sidebar') {
			try {
				const result = await this.moderationService.check(prompt);

				console.log(
					`[Moderation] Category: ${result.category}, Score: ${result.score.toFixed(3)}`
				);

				if (result.blocked) {
					client.emit('system:error', {
						code: 'MODERATION_BLOCKED',
						message: 'Your question was blocked by AI content moderation.',
						timestamp: new Date().toISOString(), // we use ISO format for consistency and easier parsing on the frontend
					});

					// Stop here. Do not send the prompt to Gemini.
					return;
				}
			} catch (error) {
				// Don't expose internal service errors to the frontend.
				console.error('[Moderation] Classification failed:', error);

				client.emit('system:error', {
					code: 'SYSTEM_ERROR',
					message: 'Content moderation is temporarily unavailable.',
					timestamp: new Date().toISOString(),
				});

				// Fail closed: do not bypass moderation on an API failure.
				return;
			}
		}

		// 6. Execute the Gemini stream.
		try {
			await this.aiService.streamAiResponse(
				prompt,
				(chunkText: string, isComplete: boolean) => {
					client.emit('ai:stream_chunk', {
						documentId,
						chunk: chunkText,
						isComplete,
					});
				},
			);
		} catch (error: unknown) {
			const message =
				error instanceof Error
					? error.message
					: 'Error executing AI prompt stream.';

			client.emit('system:error', {
				code: 'AI_STREAM_ERROR',
				message,
				timestamp: new Date().toISOString(),
			});
		}
	}

	private broadcastPresence(documentId: string) {
		const activeUsers = this.documentService.getRoomPresences(documentId);

		this.server.to(documentId).emit('room:presence', {
			documentId,
			activeUsers,
		});
	}
}