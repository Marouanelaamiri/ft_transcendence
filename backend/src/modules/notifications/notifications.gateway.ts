import { UseGuards } from '@nestjs/common';

import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  OnGatewayDisconnect,
} from '@nestjs/websockets';

import { Namespace, Socket } from 'socket.io';
import { Notification } from '@prisma/client';

import { WsJwtAuthGuard } from '../documents/guards/ws-jwt-auth.guard';

@UseGuards(WsJwtAuthGuard)
@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://localhost:8080',
    ],
    credentials: true,
  },
})
export class NotificationsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly expiryTimers = new Map<string, NodeJS.Timeout>();
  @WebSocketServer()
  server: Namespace;

  constructor(private readonly wsJwtAuthGuard: WsJwtAuthGuard) {}

  private scheduleTokenExpiry(client: Socket, expiresAt: number) {
    clearTimeout(this.expiryTimers.get(client.id));

    const checkExpiry = () => {
      const remaining = expiresAt - Date.now();

      if (remaining <= 0) {
        this.expiryTimers.delete(client.id);

        client.emit('system:error', {
          code: 'AUTH_EXPIRED',
          message: 'Session expired. Please sign in again.',
        });

        client.disconnect();
        return;
      }

      const timer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));

      this.expiryTimers.set(client.id, timer);
    };

    checkExpiry();
  }

  // Authenticate socket connection
  afterInit(namespace: Namespace) {
    namespace.use((socket, next) => {
      this.wsJwtAuthGuard.authenticate(socket).then(
        () => next(),
        () => next(new Error('Unauthorized')),
      );
    });
  }

  // Join private user room

  async handleConnection(client: Socket) {
    const user = await this.wsJwtAuthGuard.registerConnection(client);
    if (!user || !client.connected) return;

    this.scheduleTokenExpiry(client, user.expiresAt);

    if (!client.connected) return;

    client.join(`user:${user.id}`);
  }

  handleDisconnect(client: Socket) {
    clearTimeout(this.expiryTimers.get(client.id));
    this.expiryTimers.delete(client.id);
  }

  // Test connection
  @SubscribeMessage('notifications:ping')
  handlePing(@ConnectedSocket() client: Socket) {
    const user = this.wsJwtAuthGuard.assertAuthenticated(client);

    return {
      ok: true,
      userId: user.id,
    };
  }

  // Send notification to a specific user
  notifyUser(userId: string, notification: Notification) {
    try {
      this.server.to(`user:${userId}`).emit('notification:new', {
        id: notification.id,
        type: notification.type,
        actorId: notification.actorId,
        referenceId: notification.referenceId,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
      });
    } catch (error) {
      console.error('Notification delivery failed:', error);
    }
  }
}
