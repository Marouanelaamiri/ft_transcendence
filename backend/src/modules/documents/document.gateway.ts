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

import {
	ClientToServerEvents,
	ServerToClientEvents,
	JoinDocumentPayload,
	DocumentEditPayload,
	AIPromptPayload,
	CursorMovePayload,
} from '../../../shared/types/shared-websocket-types';

import { DocumentService } from './document.service';
import { AiService } from '../ai/ai.service';

type DocumentSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type DocumentServer = Server<ClientToServerEvents, ServerToClientEvents>;

@WebSocketGateway({
	cors: {
		origin: ['http://localhost:5173', 'http://localhost:3000'],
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
		@MessageBody() payload: JoinDocumentPayload,
	) {
		const { documentId, userId, username } = payload;

		const previousRoom = this.documentService.removeClient(client.id);

		if (previousRoom) {
			client.leave(previousRoom);
			this.broadcastPresence(previousRoom);
		}

		client.join(documentId);

		this.documentService.addClientToRoom(documentId, client.id, {
			userId,
			username,
		});

		this.broadcastPresence(documentId);

		try {
			const currentDoc = await this.documentService.getDocument(documentId);

			client.emit('doc:sync', {
				documentId,
				title: currentDoc.title,
				changes: {
					from: { line: 0, ch: 0 },
					to: { line: 0, ch: 0 },
					text: currentDoc.content.split('\n'),
				},
			});
		} catch (error: unknown) {
			const message =
				error instanceof Error ? error.message : 'Error fetching document';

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
		@MessageBody() payload: CursorMovePayload,
	) {
		// 1. Get the username of the person who moved their cursor
		const presence = this.documentService
			.getRoomPresences(payload.documentId)
			.find((p) => p.userId === payload.userId);

		if (presence) {
			// 2. Broadcast to everyone else in the room
			client.to(payload.documentId).emit('cursor:sync', {
				userId: payload.userId,
				username: presence.username,
				line: payload.line,
				ch: payload.ch,
			});
		}
	}

	@SubscribeMessage('doc:typing')
	handleTyping(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: { documentId: string; username: string },
	) {
		// Instantly broadcast the typing lock to all OTHER users in the room
		client.to(payload.documentId).emit('doc:typing', payload.username);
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
		@MessageBody() payload: DocumentEditPayload,
	) {
		const { documentId, changes } = payload;

		// Authorization: reject edits if the socket has not joined this room
		if (!client.rooms.has(documentId)) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message: `Socket is not registered in document room ${documentId}`,
				timestamp: new Date().toISOString(),
			});
			return;
		}

		// 1. INSTANT BROADCAST: Send text to peers immediately so the UI doesn't lag
		client.to(documentId).emit('doc:sync', payload);

		// 2. DATABASE DEBOUNCE: Delay the PostgreSQL write
		if (changes?.text) {
			// Clear the previous pending save if it exists
			if (this.pendingSaves.has(documentId)) {
				clearTimeout(this.pendingSaves.get(documentId));
			}

			// Create a new timer that waits 2 seconds after the last edit before writing to the DB
			const timeoutId = setTimeout(async () => {
				try {
					await this.documentService.updateDocumentText(
						documentId,
						changes.text.join('\n'),
					);
					// Cleanup the map once successfully saved
					this.pendingSaves.delete(documentId);
				} catch (error: unknown) {
					console.error(`[DB Save Error] Failed to persist document ${documentId}:`, error);
				}
			}, 2000); // 2000ms delay

			this.pendingSaves.set(documentId, timeoutId);
		}
	}
	@SubscribeMessage('doc:rename')
	async handleRename(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: { documentId: string; title: string },
	) {
		const { documentId, title } = payload;

		// 1. INSTANT BROADCAST: Send to peers so UI stays fast
		client.to(documentId).emit('doc:rename', title);

		// 2. DATABASE SAVE: Commit the new title to PostgreSQL
		try {
			await this.documentService.updateDocumentTitle(documentId, title);
		} catch (error: unknown) {
			console.error(`[DB Save Error] Failed to rename document ${documentId}:`, error);
		}
	}

	@SubscribeMessage('ai:prompt')
	async handleAiPrompt(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: AIPromptPayload,
	) {
		const { documentId, prompt } = payload;

		// 1. Rate Limiting Check (5-second cooldown)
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
		this.aiRateLimitMap.set(client.id, now);

		// 2. Authorization Check
		if (!client.rooms.has(documentId)) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message: `Socket is not registered in document room ${documentId}`,
				timestamp: new Date().toISOString(),
			});
			return;
		}

		// 3. Execute AI Stream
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
			const message = error instanceof Error ? error.message : 'Error executing AI prompt stream.';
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