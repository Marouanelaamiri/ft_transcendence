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
import { DocumentService } from './document.service';

@WebSocketGateway({
  cors: {
    origin: '*', // Allows cross-origin socket connections from Vite frontend
  },
})
export class DocumentGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private readonly documentService: DocumentService) {}

  // 1. Connection & Disconnection Handshakes
  handleConnection(client: Socket) {
    console.log(`🟢 [DocumentGateway] Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`🔴 [DocumentGateway] Client disconnected: ${client.id}`);
    const leftRoom = this.documentService.removeClient(client.id);
    if (leftRoom) {
      client.leave(leftRoom);
      this.broadcastPresence(leftRoom);
    }
  }

  // 2. Room Joining & Isolation Multiplexing ('doc:join')
  @SubscribeMessage('doc:join')
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { documentId: string; userId: string; username: string },
  ) {
    const { documentId, userId, username } = payload;
    console.log(`📥 [doc:join] Client ${client.id} (${username}) entering room: [${documentId}]`);

    // Clean up any previous room registration for this socket
    const prevRoom = this.documentService.removeClient(client.id);
    if (prevRoom) {
      client.leave(prevRoom);
      this.broadcastPresence(prevRoom);
    }

    // Join physical Socket.io room channel
    client.join(documentId);

    // Track user presence inside DocumentService
    this.documentService.addClientToRoom(documentId, client.id, { userId, username });

    // Broadcast updated presence array to everyone in this document room
    this.broadcastPresence(documentId);

    // Send current document state to the newly joined client
    const currentDoc = this.documentService.getDocument(documentId);
    client.emit('doc:sync', {
      documentId,
      changes: {
        from: { line: 0, ch: 0 },
        to: { line: 0, ch: 0 },
        text: currentDoc.text.split('\n'),
      },
      revision: currentDoc.revision,
    });
  }

  // 3. Leaving Room ('doc:leave')
  @SubscribeMessage('doc:leave')
  handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() documentId: string,
  ) {
    console.log(`🚪 [doc:leave] Client ${client.id} leaving room: [${documentId}]`);
    client.leave(documentId);
    this.documentService.removeClient(client.id);
    this.broadcastPresence(documentId);
  }

  // 4. Collaborative Text Synchronization ('doc:edit')
  @SubscribeMessage('doc:edit')
  handleEdit(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: {
      documentId: string;
      userId: string;
      changes: { text: string[] };
      revision: number;
    },
  ) {
    const { documentId, changes, revision } = payload;

    // Update document state in memory/service
    if (changes && changes.text) {
      this.documentService.updateDocumentText(documentId, changes.text.join('\n'), revision);
    }

    // Broadcast edits to all OTHER clients in the document room (excludes sender)
    client.to(documentId).emit('doc:sync', payload);
    console.log(`📝 [doc:edit] Broadcasted edit for [${documentId}] (Revision ${revision})`);
  }

  // 5. Copilot AI Prompt Stream Generation ('ai:prompt')
  @SubscribeMessage('ai:prompt')
  async handleAiPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { documentId: string; userId: string; prompt: string },
  ) {
    const { documentId, prompt } = payload;
    console.log(`🤖 [ai:prompt] Processing AI request for room [${documentId}]: "${prompt}"`);

    try {
      await this.documentService.streamAiResponse(prompt, (chunkText: string, isComplete: boolean) => {
        client.emit('ai:stream_chunk', {
          documentId,
          chunk: chunkText,
          isComplete,
        });
      });
    } catch (error: any) {
      console.error('❌ [ai:prompt] Error processing AI prompt:', error);
      client.emit('system:error', {
        code: 'AI_STREAM_ERROR',
        message: error.message || 'Error executing AI prompt stream.',
      });
    }
  }

  // Helper method to broadcast room membership
  private broadcastPresence(documentId: string) {
    const activeUsers = this.documentService.getRoomPresences(documentId);
    this.server.to(documentId).emit('room:presence', {
      documentId,
      activeUsers,
    });
  }
}
