import { io } from 'socket.io-client';

export function connectNotificationSocket() {
  return io('/notifications', {
    path: '/socket.io',
    withCredentials: true,
  });
}