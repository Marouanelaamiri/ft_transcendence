import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const socket: Socket = io('http://localhost:3000', {
  autoConnect: false,
});

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState<boolean>(
    socket.connected,
  );

  useEffect(() => {
    const onConnect = () => {
      setIsConnected(true);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);

      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, []);

  return {
    socket,
    isConnected,
  };
};