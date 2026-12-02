import { Injectable } from '@nestjs/common';
import type { Socket } from 'socket.io';

@Injectable()
export class SessionSocketsService {
  private readonly bySession = new Map<string, Set<Socket>>();

  track(sid: string, socket: Socket): void {
    const sockets = this.bySession.get(sid) ?? new Set<Socket>();
    sockets.add(socket);
    this.bySession.set(sid, sockets);

    socket.once('disconnect', () => {
      sockets.delete(socket);
      if (sockets.size === 0 && this.bySession.get(sid) === sockets) {
        this.bySession.delete(sid);
      }
    });
  }

  disconnectSession(sid: string): void {
    const sockets = this.bySession.get(sid);
    if (!sockets) return;

    this.bySession.delete(sid);

    for (const socket of [...sockets]) {
      socket.emit('system:error', {
        code: 'AUTH_EXPIRED',
        message: 'You signed out. Please sign in again.',
      });
      socket.disconnect(true);
    }
  }
}