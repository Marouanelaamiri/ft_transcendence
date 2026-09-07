/**
 * ft_transcendence Shared WebSocket Type Definitions
 * 
 * Think of these TypeScript interfaces like C/C++ network structs or 
 * serialization contracts. They define the exact byte layout (JSON payload)
 * that is sent over TCP via Socket.io. Both your NestJS backend (gateway) 
 * and your React frontend (hooks) will import this file to guarantee 
 * compile-time safety and prevent runtime schema mismatches 
 */

// ============================================================================
// 1. Core Data Models (Entity Interfaces)
// ============================================================================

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
// 2. Client-to-Server Event Payloads (Incoming to NestJS)
// ============================================================================

/**
 * Payload sent when a user opens a document to join the active room.
 * Equivalent to joining a channel or multiplexing a socket file descriptor  
 */
export interface JoinDocumentPayload {
  documentId: string;
  userId: string;
  username: string;
}

/**
 * Payload sent on every keystroke or selection change to track active cursors  
 */
export interface CursorMovePayload {
  documentId: string;
  userId: string;
  line: number;
  ch: number; // Character offset on the active line
}

/**
 * Payload representing a text delta change.
 * In a real-time collaborative editor, this transmits incremental insertions/deletions  
 */
export interface DocumentEditPayload {
  documentId: string;
  userId: string;
  /** The change range or complete updated chunk    */
  changes: {
    from: { line: number; ch: number };
    to: { line: number; ch: number };
    text: string[]; // Lines of text inserted to replace the range   
  };
  revision: number; // Monotonically increasing counter to resolve race conditions   
}

/**
 * Payload sent to trigger the LLM system interface (Gemini API)  
 */
export interface AIPromptPayload {
  documentId: string;
  userId: string;
  prompt: string;
  contextRange?: {
    startLine: number;
    endLine: number;
  };
}

// ============================================================================
// 3. Server-to-Client Event Payloads (Outgoing from NestJS)
// ============================================================================

/**
 * Broadcasted to notify clients of current active members in the workspace  
 */
export interface RoomPresencePayload {
  documentId: string;
  activeUsers: UserPresence[];
}

/**
 * Broadcasted to synchronize remote cursor coordinates  
 */
export interface SyncCursorPayload {
  userId: string;
  username: string;
  line: number;
  ch: number;
}

/**
 * Broadcasted to apply live edits to remote users' editor views  
 */
export interface SyncEditPayload {
  userId: string;
  changes: {
    from: { line: number; ch: number };
    to: { line: number; ch: number };
    text: string[];
  };
  revision: number;
}

/**
 * Streamed payload chunks coming from the Gemini LLM service.
 * Emits in chunks to provide immediate progressive rendering on the React UI  
 */
export interface AIStreamChunkPayload {
  documentId: string;
  chunk: string;
  isComplete: boolean;
  error?: string;
}

/**
 * System alert payload, primarily used when the AI Content Moderation Interceptor
 * flags a toxic edit (toxicity score > 0.8) and rejects the database commit  
 */
export interface SystemErrorPayload {
  code: 'MODERATION_BLOCKED' | 'RATE_LIMIT_EXCEEDED' | 'UNAUTHORIZED';
  message: string;
  timestamp: string;
}

// ============================================================================
// 4. Strong Event Map Contracts
// ============================================================================

/**
 * Map of events sent from the Client (React) -> Server (NestJS)  
 */
export interface ClientToServerEvents {
  'doc:join': (payload: JoinDocumentPayload) => void;
  'doc:leave': (documentId: string) => void;
  'cursor:move': (payload: CursorMovePayload) => void;
  'doc:edit': (payload: DocumentEditPayload) => void;
  'ai:prompt': (payload: AIPromptPayload) => void;
}

/**
 * Map of events emitted from the Server (NestJS) -> Client (React) 
 */
export interface ServerToClientEvents {
  'room:presence': (payload: RoomPresencePayload) => void;
  'cursor:sync': (payload: SyncCursorPayload) => void;
  'doc:sync': (payload: SyncEditPayload) => void;
  'ai:stream_chunk': (payload: AIStreamChunkPayload) => void;
  'system:error': (payload: SystemErrorPayload) => void;
}