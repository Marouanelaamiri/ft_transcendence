import { io } from 'socket.io-client';

export function connectChatSocket() {
  return io('/chat', {
    path: '/socket.io',
    withCredentials: true,
  });
}