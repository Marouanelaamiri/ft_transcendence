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
import { AiService } from '../ai/ai.service'; // <-- Import AiService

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
  server: Server;

  constructor(
    private readonly documentService: DocumentService,
    private readonly aiService: AiService, // <-- Inject AiService here
  ) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    const leftRoom = this.documentService.removeClient(client.id);
    if (leftRoom) {
      client.leave(leftRoom);
      this.broadcastPresence(leftRoom);
    }
  }

  @SubscribeMessage('doc:join')
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { documentId: string; userId: string; username: string },
  ) {
    const { documentId, userId, username } = payload;
    const previousRoom = this.documentService.removeClient(client.id);

    if (previousRoom) {
      client.leave(previousRoom);
      this.broadcastPresence(previousRoom);
    }

    client.join(documentId);
    this.documentService.addClientToRoom(documentId, client.id, { userId, username });
    this.broadcastPresence(documentId);

    const currentDoc = await this.documentService.getDocument(documentId);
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
  handleLeave(@ConnectedSocket() client: Socket, @MessageBody() documentId: string) {
    client.leave(documentId);
    this.documentService.removeClient(client.id);
    this.broadcastPresence(documentId);
  }

  @SubscribeMessage('doc:edit')
  async handleEdit(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { documentId: string; userId: string; changes: { text: string[] } },
  ) {
    const { documentId, changes } = payload;
    if (changes?.text) {
      await this.documentService.updateDocumentText(documentId, changes.text.join('\n'));
    }
    client.to(documentId).emit('doc:sync', payload);
  }

  @SubscribeMessage('ai:prompt')
  async handleAiPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { documentId: string; userId: string; prompt: string },
  ) {
    const { documentId, prompt } = payload;

    try {
      // Stream chunks directly using the optimized AiService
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
    } catch (error: any) {
      client.emit('system:error', {
        code: 'AI_STREAM_ERROR',
        message: error?.message || 'Error executing AI prompt stream.',
      });
    }
  }

  private broadcastPresence(documentId: string) {
    const activeUsers = this.documentService.getRoomPresences(documentId);
    this.server.to(documentId).emit('room:presence', { documentId, activeUsers });
  }
}