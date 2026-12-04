/**
 * Shared WebSocket protocol types.
 *
 * These interfaces describe the JSON payloads exchanged between
 * the React frontend and the NestJS backend.
 */

export interface UserPresence {
	userId: string;
	username: string;
	avatarUrl?: string;
	cursor?: {
		line: number;
		ch: number;
	};
}

// ============================================================================
// Client -> Server
// ============================================================================

export interface JoinDocumentPayload {
	documentId: string;
}

export interface CursorMovePayload {
	documentId: string;
	userId: string;
	line: number;
	ch: number;
}

export interface DocumentEditPayload {
	documentId: string;
	userId: string;
	changes: {
		from: { line: number; ch: number };
		to: { line: number; ch: number };
		text: string[];
		baseVersion: number;
	};
}

export type DocumentEditAck =
	| { ok: true; version: number }
	| { ok: false; conflict?: { content: string; version: number } };
	
export interface InlineAiApplyPayload {
	documentId: string;
	baseVersion: number;
	startIndex: number;
	endIndex: number;
	replacement: string;
}

export type InlineAiApplyAck =
	| { ok: true }
	| { ok: false; reason: 'conflict' | 'invalid-range' | 'unavailable' };

export interface AIPromptPayload {
	requestId: string;
	documentId: string;
	userId: string;
	prompt: string;

	// Distinguishes sidebar questions from inline editor actions.
	mode: 'sidebar' | 'inline';

	contextRange?: {
		startLine: number;
		endLine: number;
	};
}

// ============================================================================
// Server -> Client
// ============================================================================

export interface RoomPresencePayload {
	documentId: string;
	activeUsers: UserPresence[];
}

export interface SyncCursorPayload {
	userId: string;
	username: string;
	line: number;
	ch: number;
}

/**
 * Used for both:
 * - initial document synchronization after doc:join
 * - remote document edits
 *
 * userId is optional because the initial document sync does not
 * originate from another user.
 */
export interface SyncEditPayload {
	documentId: string;
	userId?: string;
	title?: string;
	canEdit?: boolean;
	version: number;
	changes: {
		from: { line: number; ch: number };
		to: { line: number; ch: number };
		text: string[];
	};
}

export interface AIStreamChunkPayload {
	requestId: string;
	documentId: string;
	chunk: string;
	isComplete: boolean;
}

export interface DocumentSaveStatusPayload {
	documentId: string;
	status: 'pending' | 'saving' | 'saved' | 'error';
	message?: string;
}

export interface SystemErrorPayload {
	code:
	| 'MODERATION_BLOCKED'
	| 'RATE_LIMIT_EXCEEDED'
	| 'UNAUTHORIZED'
	| 'AI_STREAM_ERROR'
	| 'AI_REQUEST_IN_PROGRESS'
	| 'NOT_FOUND'
	| 'ACCESS_REVOKED'
	| 'AUTH_EXPIRED'
	| 'SYSTEM_ERROR'
	| 'DOCUMENT_DELETED'
	| 'AI_PROMPT_TOO_LARGE';
	message: string;
	timestamp?: string;
	documentId?: string;
	requestId?: string;
}

// ============================================================================
// Strong event maps
// ============================================================================

export interface ClientToServerEvents {
	'doc:rename': (payload: { documentId: string; title: string }) => void;
	'doc:typing': (payload: { documentId: string; username: string }) => void;
	'doc:join': (payload: JoinDocumentPayload) => void;
	'doc:leave': (documentId: string) => void;
	'cursor:move': (payload: CursorMovePayload) => void;
	'doc:edit': (payload: DocumentEditPayload, acknowledge: (result: DocumentEditAck) => void) => void;
	'doc:apply_inline_ai': (
		payload: InlineAiApplyPayload,
		acknowledge: (result: InlineAiApplyAck) => void,
	) => void;
	'ai:prompt': (payload: AIPromptPayload) => void;
}

export interface ServerToClientEvents {
	'doc:save_status': (payload: DocumentSaveStatusPayload) => void;
	'doc:rename': (title: string) => void;
	'doc:typing': (username: string) => void;
	'room:presence': (payload: RoomPresencePayload) => void;
	'cursor:sync': (payload: SyncCursorPayload) => void;
	'doc:sync': (payload: SyncEditPayload) => void;
	'ai:stream_chunk': (payload: AIStreamChunkPayload) => void;
	'system:error': (payload: SystemErrorPayload) => void;
}
