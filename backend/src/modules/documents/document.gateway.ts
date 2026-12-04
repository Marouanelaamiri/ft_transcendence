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
import { ApplyInlineAiDto } from './dto/apply-inline-ai.dto';
import { PermissionsService } from '../permissions/permissions.service';
import { NotFoundException, OnModuleDestroy, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { WsException, OnGatewayInit } from '@nestjs/websockets';
import { ModerationService, ModerationInputTooLargeError } from '../ai/moderation.service'
import { WsJwtAuthGuard } from './guards/ws-jwt-auth.guard';
import { randomUUID } from 'node:crypto';

import {
	ClientToServerEvents,
	ServerToClientEvents,
	DocumentEditPayload,
	DocumentEditAck,
	SystemErrorPayload,
	DocumentSaveStatusPayload,
	SyncEditPayload,
	InlineAiApplyAck,
} from '../../../../shared/types/shared-websocket-types';

import { DocumentService } from './document.service';
import { AiService } from '../ai/ai.service';

// Socket types narrow events so gateway handlers can emit and receive known payloads.
type DocumentSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type DocumentServer = Server<ClientToServerEvents, ServerToClientEvents>;

// Live in-memory document content and its accepted edit version.
type LiveDocument = {
	content: string;
	version: number;
};

// Describes an edit waiting to be persisted and retry metadata for the save.
type PendingDocumentSave = LiveDocument & {
	actorId: string;
	activityId: string;
	failures?: number;
	save?: Promise<void>;
};

// Captures document access and the latest accepted text during an asynchronous join.
type JoinSnapshot = {
	latest: LiveDocument | undefined;
	userId: string;
	workspaceId?: string;
	unavailable?: boolean;
};

// Tracks one active AI stream so it can be cancelled when the socket or request changes.
type ActiveAiRequest = {
	client: DocumentSocket;
	userId: string;
	documentId: string;
	controller: AbortController;
	timer?: NodeJS.Timeout;
	requestId: string;
	mode: AiPromptDto['mode'];
};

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
@UseGuards(WsJwtAuthGuard)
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
// Coordinates authentication, room state, editing, autosave, presence, and AI streams.
export class DocumentGateway
	implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, OnModuleDestroy {
	@WebSocketServer()
	server!: DocumentServer;

	// Gateway lifecycle and authentication state.
	private stopping = false;
	private expiryTimers = new Map<string, NodeJS.Timeout>();

	// AI request reservation and per-user stream rate limiting.
	private aiRateLimitMap = new Map<string, number>();
	private activeAiRequests = new Map<string, ActiveAiRequest>();
	private socketAiRequests = new WeakMap<DocumentSocket, ActiveAiRequest>();

	// Live, unsaved document state survives room membership and queued database writes.
	private readonly liveDocuments = new Map<string, LiveDocument>();
	private pendingSaves = new Map<string, NodeJS.Timeout>();
	// A pending save can outlive the last editor in the room.
	private pendingContents = new Map<string, PendingDocumentSave>();
	private saveQueues = new Map<string, Promise<void>>();

	// Join snapshots preserve edits accepted while permission/database checks are pending.
	private joiningDocuments = new Map<string, Set<JoinSnapshot>>();
	// Only the newest join attempt for a connected socket may complete.
	private joinAttempts = new WeakMap<DocumentSocket, symbol>();

	// Edit ordering prevents concurrently arriving edits from being applied out of turn.
	private nextEditOrder = 0;
	private readonly lastAcceptedEdit = new WeakMap<object, number>();

	constructor(
		private readonly documentService: DocumentService,
		private readonly aiService: AiService,
		private readonly permissionsService: PermissionsService,
		private readonly moderationService: ModerationService,
		private readonly wsJwtAuthGuard: WsJwtAuthGuard,

	) { }

	// Socket middleware authenticates each connection before its handlers can execute.
	afterInit(server: DocumentServer) {
		server.use((socket, next) => {
			this.wsJwtAuthGuard.authenticate(socket).then(
				() => next(),
				() => {
					const error = Object.assign(
						new Error('Authentication required. Please sign in again.'),
						{ data: { code: 'AUTH_REQUIRED' } },
					);

					next(error);
				},
			);
		});
	}

	// Registers a connection and disconnects it when its JWT expires.
	async handleConnection(client: DocumentSocket) {
		if (this.stopping) { client.disconnect(true); return; }

		const user = await this.wsJwtAuthGuard.registerConnection(client);
		if (!user || !client.connected) return;

		const checkExpiry = () => {
			const remaining = user.expiresAt - Date.now();

			if (remaining > 0) {
				const timer = setTimeout(
					checkExpiry,
					Math.min(remaining, 2147483647),
				);

				this.expiryTimers.set(client.id, timer);
				return;
			}

			this.expiryTimers.delete(client.id);

			client.emit('system:error', {
				code: 'AUTH_EXPIRED',
				message: 'Session expired. Please sign in again.',
			});

			client.disconnect(true);
		};

		checkExpiry();
	}

	// Removes room presence and cancels pending work when a socket disconnects.
	handleDisconnect(client: DocumentSocket) {
		this.cancelSocketAiRequest(client);
		this.joinAttempts.delete(client);
		clearTimeout(this.expiryTimers.get(client.id));
		this.expiryTimers.delete(client.id);
		console.log(`Client disconnected: ${client.id}`);


		const leftRoom = this.documentService.removeClient(client.id);
		delete client.data.documentWorkspaceId;
		if (leftRoom) {
			client.leave(leftRoom);
			this.broadcastPresence(leftRoom);
		}
	}

	// Joins a socket to a document after authentication and read/edit permission checks.
	@SubscribeMessage('doc:join')
	async handleJoin(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: JoinDocumentDto,
	) {
		if (this.stopping) return;
		const { documentId } = payload;
		const joinAttempt = Symbol('doc:join');
		this.cancelSocketAiRequest(client);
		this.joinAttempts.set(client, joinAttempt);

		const {
			id: userId,
			name: username,
			avatarUrl,
		} = this.wsJwtAuthGuard.assertAuthenticated(client);

		const snapshot: JoinSnapshot = {
			latest: this.liveDocuments.get(documentId) ?? this.pendingContents.get(documentId),
			userId,
		};

		let joins = this.joiningDocuments.get(documentId);
		if (!joins) {
			joins = new Set<JoinSnapshot>();
			this.joiningDocuments.set(documentId, joins);
		}
		joins.add(snapshot);

		try {
			// 1. Make sure the document actually exists.
			const currentDoc =
				await this.documentService.getDocument(documentId);
			snapshot.workspaceId = currentDoc.workspaceId;

			const canRead =
				await this.permissionsService.canReadWorkspace(
					userId,
					currentDoc.workspaceId,
				);
			const canEdit =
				await this.permissionsService.canEditDocument(
					userId,
					documentId,
				);
			// Database lookups may finish after a leave, disconnect, or newer join.
			if (this.stopping || !client.connected || this.joinAttempts.get(client) !== joinAttempt) {
				return;
			}
			// The token may have expired while the permission checks were running.
			this.wsJwtAuthGuard.assertAuthenticated(client);

			// Access or the document can disappear while the join checks are running.
			if (snapshot.unavailable || !canRead) {
				client.emit('system:error', {
					code: 'NOT_FOUND',
					documentId,
					message: 'Document unavailable.',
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
			client.data.documentWorkspaceId = currentDoc.workspaceId;

			this.documentService.addClientToRoom(
				documentId,
				client.id,
				{
					userId,
					username,
					avatarUrl: avatarUrl ?? undefined,

				},
			);

			// A waiting join can still use this snapshot if the room emptied
			// and its pending save finished during the permission checks.
			const latest = this.liveDocuments.get(documentId) ?? snapshot.latest ?? {
				content: currentDoc.content,
				version: currentDoc.contentVersion,
			};
			this.liveDocuments.set(documentId, latest);
			this.broadcastPresence(documentId);

			// Send the text and version from the same accepted edit.
			client.emit('doc:sync', {
				documentId,
				version: latest.version,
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
					text: latest.content.split('\n'),
				},
			});
			const pending = this.pendingContents.get(documentId);
			client.emit('doc:save_status', {
				documentId,
				status: pending ? (pending.failures ? 'error' : 'pending') : 'saved',
				message: pending?.failures ? 'Changes are not saved yet. Keep a copy until saving succeeds.' : undefined,
			});
		} catch (error: unknown) {
			if (this.stopping || !client.connected || this.joinAttempts.get(client) !== joinAttempt) {
				return;
			}
			const unavailable = snapshot.unavailable || error instanceof NotFoundException;
			if (!unavailable) {
				console.error(`[Document join] Failed to open document ${documentId}:`, error);
			}

			client.emit('system:error', {
				code: unavailable ? 'NOT_FOUND' : 'SYSTEM_ERROR',
				documentId,
				message: unavailable ? 'Document unavailable.' : 'Could not open the document. Please try again.',
				timestamp: new Date().toISOString(),
			});
		} finally {
			if (this.joinAttempts.get(client) === joinAttempt) {
				this.joinAttempts.delete(client);
			}
			joins.delete(snapshot);
			if (joins.size === 0) {
				this.joiningDocuments.delete(documentId);
			}
		}
	}

	// Relays the user's cursor position only to other sockets in the same document.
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

	// Broadcasts a typing indicator using the server-side authenticated username.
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

	// Leaves the document explicitly and refreshes presence for the remaining editors.
	@SubscribeMessage('doc:leave')
	handleLeave(@ConnectedSocket() client: DocumentSocket) {
		this.cancelSocketAiRequest(client);
		this.joinAttempts.delete(client);
		// Authoritative cleanup: clean up whatever room the server registered for this client
		const leftRoom = this.documentService.removeClient(client.id);
		delete client.data.documentWorkspaceId;

		if (leftRoom) {
			client.leave(leftRoom);
			this.broadcastPresence(leftRoom);
		}
	}

	// Validates and applies a CodeMirror-style text edit, then schedules persistence.
	@SubscribeMessage('doc:edit')
	async handleEdit(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: DocumentEditDto,
	): Promise<DocumentEditAck> {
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
			return { ok: false };
		}
		const editOrder = ++this.nextEditOrder;
		// 3. Check workspace/document permissions
		const canEdit = await this.permissionsService.canEditDocument(
			session.userId,
			documentId,
		);

		// Permission lookups may finish after leaving, rejoining, expiry or shutdown.
		if (!this.isCurrentDocumentSession(client, session)) return { ok: false };

		if (!canEdit) {
			client.emit('system:error', {
				code: 'UNAUTHORIZED',
				message: 'You do not have permission to edit this document.',
				timestamp: new Date().toISOString(),
			});
			return { ok: false };
		}
		const current = this.liveDocuments.get(documentId);
		if (!current) return { ok: false };
		// 4. Compare and accept in one turn. Autosave may still be writing an older version.
		if (editOrder < (this.lastAcceptedEdit.get(session) ?? 0)) {
			return { ok: false };
		}
		this.lastAcceptedEdit.set(session, editOrder);
		// Assign the version when the gateway accepts the edit, before autosave.
		const sync = this.acceptDocumentText(
			documentId,
			session.userId,
			current.version + 1,
			changes,
		);

		client.to(documentId).emit('doc:sync', sync);
		// A real text change makes other editors' inline previews stale.
		if (this.liveDocuments.get(documentId)?.content !== current.content) {
			this.cancelInlineAiAfterEdit(documentId, client);
		}
		return { ok: true, version: sync.version };
	}

	// Replaces a validated text range when inline AI output is applied by the user.
	@SubscribeMessage('doc:apply_inline_ai')
	async handleInlineAiApply(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: ApplyInlineAiDto,
	): Promise<InlineAiApplyAck> {
		const { documentId, baseVersion, startIndex, endIndex, replacement } = payload;
		const session = this.documentService.getClientSession(client.id);
		if (!session || session.documentId !== documentId) {
			return { ok: false, reason: 'unavailable' };
		}

		const canEdit = await this.permissionsService.canEditDocument(session.userId, documentId);

		if (!canEdit || !this.isCurrentDocumentSession(client, session)) {
			return { ok: false, reason: 'unavailable' };
		}

		// Compare and accept in one turn. Autosave may still be writing an older version.
		const current = this.liveDocuments.get(documentId);
		if (!current || current.version !== baseVersion) {
			return { ok: false, reason: 'conflict' };
		}
		if (startIndex >= endIndex || endIndex > current.content.length) {
			return { ok: false, reason: 'invalid-range' };
		}

		const content = current.content.slice(0, startIndex)
			+ replacement
			+ current.content.slice(endIndex);
		const sync = this.acceptDocumentText(documentId, session.userId, current.version + 1, {
			from: { line: 0, ch: 0 },
			to: { line: 0, ch: 0 },
			text: content.split('\n'),
		});
		this.server.to(documentId).emit('doc:sync', sync);
		if (content !== current.content) {
			this.cancelInlineAiAfterEdit(documentId, client);
		}
		return { ok: true };
	}

	// Updates accepted content once and shares save, join, and live-state records.
	private acceptDocumentText(
		documentId: string,
		userId: string,
		version: number,
		changes: DocumentEditPayload['changes'],
	): SyncEditPayload {
		const latest = { content: changes.text.join('\n'), version };

		// Update the room, pending save, and waiting joins in the same turn.
		this.liveDocuments.set(documentId, latest);
		this.pendingContents.set(documentId, {
			...latest,
			actorId: userId,
			activityId: randomUUID(),
		});
		for (const snapshot of this.joiningDocuments.get(documentId) ?? []) {
			snapshot.latest = latest;
		}

		this.emitSaveStatus(documentId, 'pending');
		this.scheduleSave(documentId, 2000);
		return { documentId, userId, version, changes };
	}

	// Resets the autosave timer so frequent edits are persisted as one batch.
	private scheduleSave(documentId: string, delay: number) {
		clearTimeout(this.pendingSaves.get(documentId));
		if (this.stopping) return;
		const timer = setTimeout(() => {
			void this.flushPendingSave(documentId).catch((error: unknown) => {
				console.error(`[DB Save Error] Failed to persist document ${documentId}:`, error);
			});
		}, delay);
		this.pendingSaves.set(documentId, timer);
	}

	// Notifies all editors about pending, saving, saved, or failed persistence.
	private emitSaveStatus(documentId: string, status: DocumentSaveStatusPayload['status'], message?: string) {
		this.server?.to(documentId).emit('doc:save_status', { documentId, status, message });
	}

	// Writes the latest pending snapshot in an ordered queue with retry handling.
	private async flushPendingSave(documentId: string): Promise<void> {
		clearTimeout(this.pendingSaves.get(documentId));
		this.pendingSaves.delete(documentId);

		const pending = this.pendingContents.get(documentId);
		if (!pending) return;
		if (pending.save) {
			await pending.save;
			return;
		}

		// Serialize writes so a slow older save cannot overwrite a newer save.
		const previous = this.saveQueues.get(documentId) ?? Promise.resolve();
		const save = previous.catch(() => undefined).then(async () => {
			if (!this.pendingContents.has(documentId)) return;
			await this.documentService.updateDocumentText(
				documentId,
				pending.content,
				pending.actorId,
				pending.activityId,
				pending.version,
			);
		});
		pending.save = save;
		if (this.pendingContents.get(documentId) === pending) this.emitSaveStatus(documentId, 'saving');
		this.saveQueues.set(documentId, save);

		try {
			await save;
			// Never remove content that was replaced by an edit during this save.
			if (this.pendingContents.get(documentId) === pending) {
				this.pendingContents.delete(documentId);
				this.emitSaveStatus(documentId, 'saved');
			}
		} catch (error: unknown) {
			pending.save = undefined;
			// A deleted document no longer needs an unsaved-content entry.
			if (typeof error === 'object' && error !== null
				&& 'code' in error && error.code === 'P2025'
				&& this.pendingContents.get(documentId) === pending) {
				this.pendingContents.delete(documentId);
				this.emitSaveStatus(documentId, 'error', 'This document was deleted. Changes could not be saved.');
			} else if (this.pendingContents.get(documentId) === pending) {
				pending.failures = (pending.failures ?? 0) + 1;
				const retry = pending.failures <= 3 && !this.stopping;
				this.emitSaveStatus(documentId, 'error', retry
					? 'Changes are not saved. Retrying automatically; keep this page open.'
					: 'Changes are not saved. Keep a copy; edit again to retry.');
				if (retry) this.scheduleSave(documentId, 1000 * 2 ** (pending.failures - 1));
			}
			throw error;
		} finally {
			if (this.saveQueues.get(documentId) === save) {
				this.saveQueues.delete(documentId);
			}
		}
	}

	// Persists a new title and broadcasts it only after the database update succeeds.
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

		// Permission lookups may finish after leaving, rejoining, expiry or shutdown.
		if (!this.isCurrentDocumentSession(client, session)) return;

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
			const document = await this.documentService.updateDocumentTitle(
				documentId,
				title,
				session.userId,
			);

			// Broadcast only after persistence succeeds.
			this.broadcastDocumentRename(documentId, document.title);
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

	// Runs permissions, moderation, rate limiting, and a cancellable AI text stream.
	@SubscribeMessage('ai:prompt')
	async handleAiPrompt(
		@ConnectedSocket() client: DocumentSocket,
		@MessageBody() payload: AiPromptDto,
	) {
		if (this.stopping) return;
		const { documentId, prompt, requestId } = payload;
		const replyError = (code: SystemErrorPayload['code'], message: string) => {
			if (client.connected) client.emit('system:error', {
				code, message, documentId, requestId,
				timestamp: new Date().toISOString(),
			});
		};

		// 1. Get the server-side session for this socket
		const session = this.documentService.getClientSession(client.id);
		const user = this.wsJwtAuthGuard.assertAuthenticated(client);

		// 2. Make sure the socket is actually registered in this document
		if (!client.connected || !session || session.userId !== user.id
			|| session.documentId !== documentId || !client.rooms.has(documentId)) {
			replyError('UNAUTHORIZED', 'Socket is not registered in this document.');
			return;
		}

		// Reserve the user before awaiting permissions so simultaneous tabs cannot race.
		if (this.activeAiRequests.has(user.id)) {
			replyError('AI_REQUEST_IN_PROGRESS', 'An AI request is already running for your account.');
			return;
		}
		const job: ActiveAiRequest = {
			client, userId: user.id, documentId,
			controller: new AbortController(), requestId,
			mode: payload.mode,
		};
		this.activeAiRequests.set(user.id, job);
		this.socketAiRequests.set(client, job);
		job.timer = setTimeout(() => {
			if (this.activeAiRequests.get(user.id) !== job) return;
			this.cancelSocketAiRequest(client);
			replyError('AI_STREAM_ERROR', 'AI request timed out. Please try again.');
		}, 60000);
		job.timer.unref();

		let stage: 'permissions' | 'moderation' | 'stream' = 'permissions';
		try {
			// 3. Check whether this user is allowed to access the document
			const canRead = await this.permissionsService.canReadDocument(user.id, documentId);
			if (!this.isActiveAiRequest(job)) return;
			if (!canRead) {
				replyError('UNAUTHORIZED', 'You do not have permission to use AI for this document.');
				return;
			}
			if (payload.mode === 'inline') {
				const canEdit = await this.permissionsService.canEditDocument(user.id, documentId);
				if (!this.isActiveAiRequest(job)) return;
				if (!canEdit) {
					replyError('UNAUTHORIZED', 'You do not have permission to apply inline AI.');
					return;
				}
			}

			// 4. Rate limiting check
			// One AI request every 5 seconds per socket
			// The cooldown is now keyed by authenticated user, across sockets.
			const now = Date.now();
			const userId = user.id;
			const lastRequestTime = this.aiRateLimitMap.get(userId);
			if (lastRequestTime !== undefined && now - lastRequestTime < 5000) {
				replyError('RATE_LIMIT_EXCEEDED', 'Please wait 5 seconds before sending another AI request.');
				return;
			}
			// Only start the cooldown after authorization passed
			this.aiRateLimitMap.set(userId, now);
			// Remove expired entries without allowing reconnects to reset the cooldown.
			const cooldownTimer = setTimeout(() => {
				if (this.aiRateLimitMap.get(userId) === now) this.aiRateLimitMap.delete(userId);
			}, 5000);
			cooldownTimer.unref();

			// 5. Moderate all AI prompts before sending them to Gemini.
			stage = 'moderation';

			const moderationStarted = Date.now();

			const result = await this.moderationService.check(
				prompt,
				job.controller.signal,
			);

			console.log(
				`[AI timing] Moderation: ${Date.now() - moderationStarted} ms`,
			);

			if (!this.isActiveAiRequest(job)) return;

			console.log(
				`[Moderation] Category: ${result.category}, Score: ${result.score.toFixed(3)}`,
			);

			if (result.blocked) {
				replyError(
					'MODERATION_BLOCKED',
					'Your prompt was blocked by AI content moderation.',
				);
				// Stop here. Do not send the prompt to Gemini.
				return;
			}

			// 6. Execute the Gemini stream.
			stage = 'stream';
			await this.aiService.streamAiResponse(prompt, (chunkText, isComplete) => {
				if (!this.isActiveAiRequest(job)) return;
				client.emit('ai:stream_chunk', {
					documentId, requestId, chunk: chunkText, isComplete,
				});
			}, job.controller.signal);
		} catch (error: unknown) {
			if (!this.isActiveAiRequest(job)) return;
			if (error instanceof ModerationInputTooLargeError) {
				replyError('AI_PROMPT_TOO_LARGE', error.message);
				return;
			}
			if (stage === 'moderation') {
				console.error('[Moderation] Service error:', error);
				replyError('SYSTEM_ERROR', 'AI moderation is temporarily unavailable.');
				// Fail closed: do not send an unchecked prompt to Gemini.
			} else {
				const message = error instanceof Error ? error.message : 'Error executing AI prompt stream.';
				replyError(stage === 'stream' ? 'AI_STREAM_ERROR' : 'SYSTEM_ERROR', message);
			}
		} finally {
			this.releaseAiRequest(job);
		}
	}

	// Confirms that an AI request still belongs to the active, authenticated socket session.
	private isActiveAiRequest(job: ActiveAiRequest): boolean {
		const session = this.documentService.getClientSession(job.client.id);
		return !this.stopping && this.activeAiRequests.get(job.userId) === job
			&& !job.controller.signal.aborted && job.client.connected
			&& session?.userId === job.userId && session.documentId === job.documentId
			&& job.client.rooms.has(job.documentId)
			&& job.client.data.user?.expiresAt > Date.now();
	}

	// Releases stream reservation and timeout state after an AI request finishes.
	private releaseAiRequest(job: ActiveAiRequest) {
		clearTimeout(job.timer);
		if (this.activeAiRequests.get(job.userId) === job) this.activeAiRequests.delete(job.userId);
		if (this.socketAiRequests.get(job.client) === job) this.socketAiRequests.delete(job.client);
	}

	// Cancels inline AI streams on other sockets after the document text changes.
	private cancelInlineAiAfterEdit(documentId: string, editor: DocumentSocket) {
		for (const job of this.activeAiRequests.values()) {
			if (
				job.documentId !== documentId ||
				job.mode !== 'inline' ||
				job.client === editor ||
				!this.isActiveAiRequest(job)
			) {
				continue;
			}

			this.cancelSocketAiRequest(job.client);
			job.client.emit('system:error', {
				code: 'AI_STREAM_ERROR',
				documentId,
				requestId: job.requestId,
				message: 'The document changed. Select the text again and retry.',
			});
		}
	}

	// Aborts the AI stream associated with a socket and removes its reservation.
	private cancelSocketAiRequest(client: DocumentSocket) {
		const job = this.socketAiRequests.get(client);
		if (!job) return;
		this.releaseAiRequest(job);
		job.controller.abort();
	}

	// Verifies that a room operation still targets the same joined socket session.
	private isCurrentDocumentSession(
		client: DocumentSocket,
		session: NonNullable<ReturnType<DocumentService['getClientSession']>>,
	): boolean {
		if (this.stopping || !client.connected
			|| this.documentService.getClientSession(client.id) !== session
			|| !client.rooms.has(session.documentId)) return false;
		const user = this.wsJwtAuthGuard.assertAuthenticated(client);
		return user.id === session.userId;
	}

	// MembershipService calls this after the membership removal commits.
	// Revokes live document access and notifies all affected sockets.
	revokeWorkspaceAccess(workspaceId: string, userId: string) {
		// Mark matching pending joins so they can reply with a scoped error.
		for (const joins of this.joiningDocuments.values()) {
			for (const snapshot of joins) {
				if (snapshot.userId === userId && snapshot.workspaceId === workspaceId) {
					snapshot.unavailable = true;
				}
			}
		}

		const changedRooms = new Set<string>();
		for (const client of this.server.sockets.sockets.values()) {
			if (client.data.user?.id !== userId) continue;
			if (client.data.documentWorkspaceId !== workspaceId) continue;
			this.cancelSocketAiRequest(client);
			const documentId = this.documentService.removeClient(client.id);
			delete client.data.documentWorkspaceId;
			if (!documentId) continue;
			client.leave(documentId);
			changedRooms.add(documentId);
			client.emit('system:error', {
				code: 'ACCESS_REVOKED', documentId,
				message: 'Your access to this workspace was removed.',
			});
		}
		for (const documentId of changedRooms) this.broadcastPresence(documentId);

	}

	// Cleans live state and disconnects editors after a document is deleted.
	handleDocumentDeleted(documentId: string) {
		clearTimeout(this.pendingSaves.get(documentId));
		this.pendingSaves.delete(documentId);
		this.pendingContents.delete(documentId);
		this.liveDocuments.delete(documentId);

		// A join may already have read the document before deletion committed.
		for (const snapshot of this.joiningDocuments.get(documentId) ?? []) {
			snapshot.unavailable = true;
			snapshot.latest = undefined;
		}

		for (const client of this.server.sockets.sockets.values()) {
			const session = this.documentService.getClientSession(client.id);
			if (session?.documentId !== documentId) continue;

			this.cancelSocketAiRequest(client);
			client.emit('system:error', {
				code: 'DOCUMENT_DELETED',
				documentId,
				message: 'This document was deleted.',
			});
			this.documentService.removeClient(client.id);
			delete client.data.documentWorkspaceId;
			client.leave(documentId);
		}
	}

	// Gracefully cancels AI work and flushes pending document writes during shutdown.
	async onModuleDestroy() {
		this.stopping = true;
		for (const job of [...this.activeAiRequests.values()]) this.cancelSocketAiRequest(job.client);
		for (const timer of this.expiryTimers.values()) clearTimeout(timer);
		this.expiryTimers.clear();
		for (const timer of this.pendingSaves.values()) clearTimeout(timer);
		this.pendingSaves.clear();

		// Flush before Prisma's onApplicationShutdown disconnects the database.
		const end = Date.now() + 8000;
		const drain = Promise.all([...this.pendingContents.keys()].map(async documentId => {
			for (let attempt = 0; attempt < 4 && Date.now() < end && this.pendingContents.has(documentId); attempt++) {
				try { await this.flushPendingSave(documentId); }
				catch (error: unknown) { console.error(`[Shutdown Save Error] ${documentId}:`, error); }
			}
		}));
		let deadline: NodeJS.Timeout | undefined;
		try {
			await Promise.race([drain, new Promise<void>(resolve => {
				deadline = setTimeout(resolve, 8000);
			})]);
		} finally { clearTimeout(deadline); }
		if (this.pendingContents.size) {
			console.error('[Shutdown Save Error] Unsaved documents remain:', [...this.pendingContents.keys()]);
		}
	}

	// HTTP and socket renames notify every editor viewing this document.
	broadcastDocumentRename(documentId: string, title: string) {
		this.server.to(documentId).emit('doc:rename', title);
	}
	private broadcastPresence(documentId: string) {
		const activeUsers = this.documentService.getRoomPresences(documentId);
		if (activeUsers.length === 0) {
			// The pending save keeps its own copy after the last editor leaves.
			this.liveDocuments.delete(documentId);
		}

		this.server.to(documentId).emit('room:presence', {
			documentId,
			activeUsers,
		});
	}
}
