import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  ClientToServerEvents, 
  ServerToClientEvents 
} from '../../../../../shared/types/shared-websocket-types';

const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || window.location.origin;

const socketInstance: Socket<ServerToClientEvents, ClientToServerEvents> = io(BACKEND_URL, {
  autoConnect: false,
  withCredentials: true,
});

export const useSocket = () => {
  // Track the actual connection status so the UI can unlock the editor
  const [isConnected, setIsConnected] = useState(socketInstance.connected);

  useEffect(() => {
    socketInstance.connect();

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socketInstance.on('connect', onConnect);
    socketInstance.on('disconnect', onDisconnect);

    return () => {
      socketInstance.off('connect', onConnect);
      socketInstance.off('disconnect', onDisconnect);
    };
  }, []);

  return { socket: socketInstance, isConnected };
};