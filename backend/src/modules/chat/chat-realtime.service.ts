import { Injectable } from '@nestjs/common';
import type { Message } from '@prisma/client';
import { Namespace } from 'socket.io';

@Injectable()
export class ChatRealtimeService {
  private namespace?: Namespace;

  registerNamespace(namespace: Namespace) {
    this.namespace = namespace;
  }

  emitMessage(userId: string, message: Message) {
    if (!this.namespace) {
      console.warn('Chat namespace not initialized');
      return;
    }

    try {
      this.namespace.to(`user:${userId}`).emit('message:receive', message);
    } catch (error) {
      console.error('Chat real-time delivery failed:', error);
    }
  }

  emitFriendshipChanged(userId: string, otherUserId: string) {
    if (!this.namespace) return;

    try {
      this.namespace.to(`user:${userId}`).emit('friendship:changed', {
        otherUserId,
      });

      this.namespace.to(`user:${otherUserId}`).emit('friendship:changed', {
        otherUserId: userId,
      });
    } catch (error) {
      console.error('Friendship event delivery failed:', error);
    }
  }
}
