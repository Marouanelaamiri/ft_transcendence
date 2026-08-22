import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect
} from '@nestjs/websockets';
import { Socket } from 'socket.io';

// Enables cross-origin requests so your Vite frontend on port 5173 can connect
@WebSocketGateway({ cors: { origin: '*' } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  
  handleConnection(client: Socket) {
    console.log(`🟢 Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`🔴 Client disconnected: ${client.id}`);
  }

  // Basic event handler to test two-way communication
  @SubscribeMessage('pingServer')
  handlePing(@MessageBody() data: any, @ConnectedSocket() client: Socket): string {
    console.log(`Received ping from ${client.id}:`, data);
    return 'Pong! Gateway is fully operational.';
  }
}
