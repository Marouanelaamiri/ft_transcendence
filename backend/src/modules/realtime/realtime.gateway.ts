import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { 
  ClientToServerEvents, 
  ServerToClientEvents, 
  DocumentEditPayload 
} from '../../common/types/shared-websocket-types';

@WebSocketGateway({ cors: { origin: '*' } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  
  // Strongly type your Socket.io Server instance to match the schema contracts   
  @WebSocketServer()
  server: Server<ClientToServerEvents, ServerToClientEvents>;

  handleConnection(client: Socket) {
    console.log(`🟢 Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`🔴 Client disconnected: ${client.id}`);
  }

  /**
   * Listen to the 'doc:edit' event emitted from the debounced React editor
   */
  @SubscribeMessage('doc:edit')
  handleDocumentEdit(
    @MessageBody() payload: DocumentEditPayload,
    @ConnectedSocket() client: Socket
  ): void {
    const textPreview = payload.changes.text[0]?.substring(0, 30) || '';
    
    // 1. Log the incoming edit event in your terminal
    console.log(`📝 Received Edit from User [${payload.userId}] on Doc [${payload.documentId}] (Rev: ${payload.revision})`);
    console.log(`   Content preview: "${textPreview}..."`);

    // 2. Broadcast the sync payload to all other socket descriptors connected to this specific document room
    client.to(payload.documentId).emit('doc:sync', {
      userId: payload.userId,
      changes: payload.changes,
      revision: payload.revision
    });
  }
}