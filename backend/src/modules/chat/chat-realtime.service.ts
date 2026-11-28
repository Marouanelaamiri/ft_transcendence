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
}
