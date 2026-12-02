import {
  UseGuards,
  HttpException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  WsException,
  OnGatewayDisconnect,
} from '@nestjs/websockets';

import { Namespace, Socket } from 'socket.io';

import { WsJwtAuthGuard } from '../documents/guards/ws-jwt-auth.guard';
import { ConversationsService } from './services/conversations.service';
import { MessageService } from './services/message.service';
import { SendSocketMessageDto } from './dto/send-socket-message.dto';
import { ReadSocketMessagesDto } from './dto/read-socket-messages.dto';
import { ChatRealtimeService } from './chat-realtime.service';

@UseGuards(WsJwtAuthGuard)
@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://localhost:8080',
    ],
    credentials: true,
  },
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Namespace;

  private readonly onlineSockets = new Map<string, Set<string>>();
  private readonly expiryTimers = new Map<string, NodeJS.Timeout>();

  constructor(
  private readonly wsJwtAuthGuard: WsJwtAuthGuard,
  private readonly conversationsService: ConversationsService,
  private readonly messagesService: MessageService,
  private readonly chatRealtimeService: ChatRealtimeService,
) {}

  // Authenticate before accepting a connection
  afterInit(namespace: Namespace) {
    this.chatRealtimeService.registerNamespace(namespace);
    namespace.use((socket, next) => {
      this.wsJwtAuthGuard.authenticate(socket).then(
        () => next(),
        () => next(new Error('Unauthorized')),
      );
    });
  }

  // Called when user connects

  async handleConnection(client: Socket) {
    const user = await this.wsJwtAuthGuard.registerConnection(client);
    if (!user || !client.connected) return;

    this.scheduleTokenExpiry(client, user.expiresAt);

    if (!client.connected) return;

    client.join(`user:${user.id}`);

    const sockets = this.onlineSockets.get(user.id) ?? new Set<string>();
    const wasOffline = sockets.size === 0;

    sockets.add(client.id);
    this.onlineSockets.set(user.id, sockets);

    if (wasOffline) {
      void this.broadcastPresence(user.id, true).catch((error) =>
        console.error('Online presence error:', error),
      );
    }
  }

  @SubscribeMessage('message:send')
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: () => new WsException('Invalid message payload'),
    }),
  )
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: SendSocketMessageDto,
  ) {
    const user = this.wsJwtAuthGuard.assertAuthenticated(client);

    try {
      // Validate friendship and save message
      const message = await this.messagesService.sendMessage(
        user.id,
        dto.conversationId,
        dto.content,
      );

      // Acknowledge sender
      return {
        ok: true,
        message,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        return {
          ok: false,
          error: error.message,
        };
      }

      console.error('Chat message send failed:', error);

      return {
        ok: false,
        error: 'Failed to send message',
      };
    }
  }

  @SubscribeMessage('message:read')
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: () => new WsException('Invalid read payload'),
    }),
  )
  async handleReadMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: ReadSocketMessagesDto,
  ) {
    const user = this.wsJwtAuthGuard.assertAuthenticated(client);

    try {
      // 1. Verify access and mark incoming messages as read
      const result = await this.messagesService.markMessagesAsRead(
        user.id,
        dto.conversationId,
      );

      // 2. Notify the other participant if messages were updated
      if (result.updatedCount > 0) {
        const recipientId = await this.conversationsService.getRecipientId(
          user.id,
          dto.conversationId,
        );

        this.server.to(`user:${recipientId}`).emit('message:read', {
          conversationId: dto.conversationId,
          readerId: user.id,
          updatedCount: result.updatedCount,
        });
      }

      // 3. Acknowledge the reader
      return {
        ok: true,
        updatedCount: result.updatedCount,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        return {
          ok: false,
          error: error.message,
        };
      }

      console.error('Mark messages as read failed:', error);

      return {
        ok: false,
        error: 'Failed to mark messages as read',
      };
    }
  }

  handleDisconnect(client: Socket) {
    clearTimeout(this.expiryTimers.get(client.id));
    this.expiryTimers.delete(client.id);
    const userId: string | undefined = client.data.user?.id;

    if (!userId) return;

    const sockets = this.onlineSockets.get(userId);
    if (!sockets) return;

    sockets.delete(client.id);

    if (sockets.size === 0) {
      this.onlineSockets.delete(userId);

      void this.broadcastPresence(userId, false).catch((error) =>
        console.error('Offline presence error:', error),
      );
    }
  }

  private async broadcastPresence(userId: string, online: boolean) {
    const friendIds = await this.conversationsService.getFriendIds(userId);

    // Avoid sending stale events if connection state changed
    if (this.onlineSockets.has(userId) !== online) {
      return;
    }

    for (const friendId of friendIds) {
      this.server
        .to(`user:${friendId}`)
        .emit(online ? 'user:online' : 'user:offline', {
          userId,
        });
    }
  }

  @SubscribeMessage('presence:list')
  async getOnlineFriends(@ConnectedSocket() client: Socket) {
    const user = this.wsJwtAuthGuard.assertAuthenticated(client);

    const friendIds = await this.conversationsService.getFriendIds(user.id);

    return {
      userIds: friendIds.filter((id) => this.onlineSockets.has(id)),
    };
  }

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
}
