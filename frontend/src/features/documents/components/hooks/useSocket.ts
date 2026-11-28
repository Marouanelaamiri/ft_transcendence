import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../../../../context/AuthContext';
import {
  ClientToServerEvents,
  ServerToClientEvents,
} from '../../../../../shared/types/shared-websocket-types';

type DocumentSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type Connection = {
  socket: DocumentSocket;
  userId: string;
  connected: boolean;
  error: string | null;
  authRequired: boolean;
};

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || window.location.origin;

export function useSocket() {
  const { isAuthenticated, user } = useAuth();
  const userId = user?.id;
  const [connection, setConnection] = useState<Connection | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setConnection(null);
      return;
    }

    // Own this socket for exactly one login session; cleanup also runs on logout.
    const socket: DocumentSocket = io(BACKEND_URL, {
      autoConnect: false,
      withCredentials: true,
    });
    setConnection({ socket, userId, connected: false, error: null, authRequired: false });

    const update = (changes: Partial<Connection>) => {
      setConnection(current => current?.socket === socket ? { ...current, ...changes } : current);
    };
    const onConnect = () => update({ connected: true, error: null, authRequired: false });
    const onDisconnect = () => update({ connected: false });
    const onConnectError = (error: Error & { data?: { code?: string } }) => {
      const authRequired = error.data?.code === 'AUTH_REQUIRED';
      update({
        connected: false,
        authRequired,
        error: authRequired ? 'Session invalid or expired. Please sign in again.' : 'Cannot connect. Retrying…',
      });
      if (authRequired) socket.disconnect();
    };
    const onSystemError = (error: { code: string; message: string }) => {
      if (error.code !== 'AUTH_EXPIRED') return;
      update({ connected: false, error: error.message, authRequired: true });
      socket.disconnect();
    };

    // Register listeners before connecting so fast responses cannot be missed.
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('system:error', onSystemError);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('system:error', onSystemError);
      socket.disconnect();
    };
  }, [isAuthenticated, userId]);

  // Do not expose the previous account's socket while React runs effect cleanup.
  // const current = connection?.token === accessToken && connection?.userId === userId ? connection : null;
  const current = isAuthenticated && connection?.userId === userId ? connection : null;
  return {
    socket: current?.socket ?? null,
    isConnected: !!current?.connected && !!current.socket.connected,
    connectionError: current?.error ?? null,
    authRequired: current?.authRequired ?? false,
  };
}
