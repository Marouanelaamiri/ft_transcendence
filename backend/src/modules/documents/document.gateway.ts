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
} from '../../../shared/types/shared-websocket-types';

import { DocumentService } from './document.service';
import { AiService } from '../ai/ai.service';

type DocumentSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents
>;

type DocumentServer = Server<
  ClientToServerEvents,
  ServerToClientEvents
>;

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  },
})
export class DocumentGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: DocumentServer;

  constructor(
    private readonly documentService: DocumentService,
    private readonly aiService: AiService,
  ) {}

  handleConnection(client: DocumentSocket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: DocumentSocket) {
    console.log(`Client disconnected: ${client.id}`);

    const leftRoom = this.documentService.removeClient(client.id);

    if (leftRoom) {
      client.leave(leftRoom);
      this.broadcastPresence(leftRoom);
    }
  }

  @SubscribeMessage('doc:join')
  handleJoin(
    @ConnectedSocket() client: DocumentSocket,
    @MessageBody() payload: JoinDocumentPayload,
  ) {
    const { documentId, userId, username } = payload;

    const previousRoom =
      this.documentService.removeClient(client.id);

    if (previousRoom) {
      client.leave(previousRoom);
      this.broadcastPresence(previousRoom);
    }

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

    const currentDoc =
      this.documentService.getDocument(documentId);

    client.emit('doc:sync', {
      documentId,
      changes: {
        from: { line: 0, ch: 0 },
        to: { line: 0, ch: 0 },
        text: currentDoc.text.split('\n'),
      },
    });
  }

  @SubscribeMessage('doc:leave')
  handleLeave(
    @ConnectedSocket() client: DocumentSocket,
    @MessageBody() documentId: string,
  ) {
    client.leave(documentId);

    this.documentService.removeClient(client.id);
    this.broadcastPresence(documentId);
  }

  @SubscribeMessage('doc:edit')
  handleEdit(
    @ConnectedSocket() client: DocumentSocket,
    @MessageBody() payload: DocumentEditPayload,
  ) {
    const { documentId, changes } = payload;

    if (changes?.text) {
      this.documentService.updateDocumentText(
        documentId,
        changes.text.join('\n'),
      );
    }

    client.to(documentId).emit('doc:sync', payload);
  }

  @SubscribeMessage('ai:prompt')
  async handleAiPrompt(
    @ConnectedSocket() client: DocumentSocket,
    @MessageBody() payload: AIPromptPayload,
  ) {
    const { documentId, prompt } = payload;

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
    const activeUsers =
      this.documentService.getRoomPresences(documentId);

    this.server.to(documentId).emit('room:presence', {
      documentId,
      activeUsers,
    });
  }
}