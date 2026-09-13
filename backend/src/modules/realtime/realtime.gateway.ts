import {
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Simple in-memory document presence tracker [cite: 142]
interface UserPresence {
  userId: string;
  username: string;
}

interface RoomState {
  documentId: string;
  activeUsers: Map<string, UserPresence>; // Map of socketId -> presence
}

@WebSocketGateway({
  cors: {
    origin: '*', // Adjust to match frontend port in production [cite: 112]
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Track active rooms and client presences in-memory [cite: 142]
  private rooms: Map<string, Map<string, UserPresence>> = new Map(); // documentId -> Map of socket.id -> user

  // Track which room each socket is in for quick cleanups on disconnect
  private clientRoomMap: Map<string, string> = new Map(); // socket.id -> documentId

  private genAI: GoogleGenerativeAI;

  constructor() {
    // Initialize Google Gemini AI using API Key from environment variable [cite: 136]
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      console.warn('⚠️ [realtime.gateway] GEMINI_API_KEY is not defined in the environment variables.');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  // 1. Client lifecycle handshakes [cite: 118, 127]
  handleConnection(client: Socket) {
    console.log(`🔌 [WebSocket Gateway] Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`🔌 [WebSocket Gateway] Client disconnected: ${client.id}`);
    this.handleClientLeave(client);
  }

  // 2. Room Joining & Isolation Multiplexing [cite: 118, 127, 140]
  @SubscribeMessage('doc:join')
  handleJoin(client: Socket, payload: { documentId: string; userId: string; username: string }) {
    const { documentId, userId, username } = payload;
    console.log(`📥 [WebSocket Incoming] Client ${client.id} joining room: [${documentId}] as ${username}`);

    // Clean up any existing room presence for this client before joining new one
    this.handleClientLeave(client);

    // Join the physical Socket.io room channel [cite: 139]
    client.join(documentId);

    // Track active user in memory [cite: 142]
    if (!this.rooms.has(documentId)) {
      this.rooms.set(documentId, new Map());
    }
    this.rooms.get(documentId).set(client.id, { userId, username });
    this.clientRoomMap.set(client.id, documentId);

    // Broadcast the updated presence list to everyone in the room [cite: 142]
    this.broadcastPresence(documentId);
  }

  @SubscribeMessage('doc:leave')
  handleLeave(client: Socket, documentId: string) {
    console.log(`📥 [WebSocket Incoming] Client ${client.id} leaving room: [${documentId}]`);
    this.handleClientLeave(client);
  }

  // 3. Document Content Synchronization [cite: 142, 148]
  @SubscribeMessage('doc:edit')
  handleEdit(client: Socket, payload: any) {
    const { documentId } = payload;
    // Broadcast the changes to all other clients in the document room [cite: 139]
    client.to(documentId).emit('doc:sync', payload);
  }

  // 4. Copilot AI Prompt stream generation (Summarize, Rewrite, Translate) [cite: 10, 118]
  @SubscribeMessage('ai:prompt')
  async handleAiPrompt(client: Socket, payload: { documentId: string; userId: string; prompt: string }) {
    const { documentId, prompt } = payload;
    console.log(`📥 [WebSocket Incoming] Prompt received for room: [${documentId}]: "${prompt}"`);

    if (!process.env.GEMINI_API_KEY) {
      client.emit('system:error', {
        code: 'API_KEY_MISSING',
        message: 'Gemini API key is not configured on the backend environment variables.',
      });
      return;
    }

    try {
      // Use Gemini Pro model for fast stream generation [cite: 136]
      const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const result = await model.generateContentStream(prompt);

      // Stream the response chunks back to the client [cite: 10, 118]
      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        client.emit('ai:stream_chunk', {
          documentId,
          chunk: chunkText,
          isComplete: false,
        });
      }

      // Signal to the client that streaming has completed [cite: 118]
      client.emit('ai:stream_chunk', {
        documentId,
        chunk: '',
        isComplete: true,
      });
      console.log(`📡 [WebSocket Outgoing] Successfully streamed AI response to client: ${client.id}`);

    } catch (error) {
      console.error('❌ [WebSocket Gateway] Gemini API streaming error:', error);
      client.emit('system:error', {
        code: 'AI_STREAM_ERROR',
        message: error.message || 'An error occurred while communicating with the Gemini streaming service.',
      });
    }
  }

  // 5. Intelligent Semantic Autocomplete Handler (Copilot Style) [cite: 6, 118]
  @SubscribeMessage('ai:suggest')
  async handleAiSuggest(client: Socket, payload: { documentId: string; userId: string; lineText: string }) {
    const { documentId, lineText } = payload;
    console.log(`📥 [WebSocket Incoming] Autocomplete query: "${lineText}"`);

    if (!process.env.GEMINI_API_KEY) {
      return; // Fail silently for autocomplete suggestions when api keys aren't setup
    }

    try {
      const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      // Inject strict developer context to force brief completions [cite: 6]
      const systemDirective = 
        `You are an elite, contextual ghost-text autocomplete engine. ` +
        `Your job is to complete the sentence starting with the following user input block. ` +
        `Generate a brief completion of exactly 1 to 4 words. ` +
        `Do not repeat the prompt. Return ONLY the raw completion text. ` +
        `If no logical continuation exists, return an empty string.`;

      const prompt = `${systemDirective}\n\nUser text input segment: "${lineText}"`;

      const result = await model.generateContent(prompt);
      const suggestionText = result.response.text().trim();

      // Emit suggestion directly back to the querying client [cite: 118]
      client.emit('ai:suggest', {
        documentId,
        suggestion: suggestionText,
      });

      console.log(`📡 [WebSocket Outgoing] Autocomplete suggestion emitted: "${suggestionText}"`);

    } catch (error) {
      console.error('❌ [WebSocket Gateway] Autocomplete lookup failed:', error);
      // Fail silently to avoid breaking editor flow
    }
  }

  // ============================================================================
  // INTERNAL ROOM UTILITIES
  // ============================================================================

  private handleClientLeave(client: Socket) {
    const documentId = this.clientRoomMap.get(client.id);
    if (!documentId) return;

    // Leave the physical Socket.io room channel [cite: 139]
    client.leave(documentId);

    // Remove user state from storage [cite: 142]
    const activeUsersMap = this.rooms.get(documentId);
    if (activeUsersMap) {
      activeUsersMap.delete(client.id);
      if (activeUsersMap.size === 0) {
        this.rooms.delete(documentId);
      } else {
        // Broadcast updated presence to remaining users in the room [cite: 142]
        this.broadcastPresence(documentId);
      }
    }

    this.clientRoomMap.delete(client.id);
    console.log(`🚪 [WebSocket Gateway] Cleaned up presence for client: ${client.id}`);
  }

  private broadcastPresence(documentId: string) {
    const activeUsersMap = this.rooms.get(documentId);
    if (!activeUsersMap) return;

    // Compile active users array payload [cite: 142]
    const activeUsers: UserPresence[] = Array.from(activeUsersMap.values());

    // Emit presence updates only to sockets connected to this document room [cite: 139, 142]
    this.server.to(documentId).emit('room:presence', {
      documentId,
      activeUsers,
    });
  }
}