
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '../../../context/AuthContext';

import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type Notification,
} from '../services/notificationsService';

import { connectNotificationSocket } from '../services/notificationSocket';

interface NotificationsContextValue {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string;
  socketError: string;
  processingId: string | null;
  refreshNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const NotificationsContext = createContext<
  NotificationsContextValue | undefined
>(undefined);

export function NotificationsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { isAuthenticated, user } = useAuth();

  const [notifications, setNotifications] =
    useState<Notification[]>([]);

  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketError, setSocketError] = useState('');
  const [processingId, setProcessingId] =
    useState<string | null>(null);

  // Avoid updating state after unmount
  const activeRef = useRef(false);

  // Ignore outdated API responses
  const versionRef = useRef(0);

  const refreshNotifications = useCallback(async () => {
    if (!activeRef.current) return;

    const version = ++versionRef.current;

    try {
      const [data, count] = await Promise.all([
        getNotifications(),
        getUnreadCount(),
      ]);

      if (
        !activeRef.current ||
        version !== versionRef.current
      ) {
        return;
      }

      setNotifications(data);
      setUnreadCount(count.unreadCount);
      setError('');
    } catch {
      if (
        activeRef.current &&
        version === versionRef.current
      ) {
        setError('Failed to load notifications');
      }
    } finally {
      if (
        activeRef.current &&
        version === versionRef.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  // One socket for all Dashboard pages
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      activeRef.current = false;
      versionRef.current++;

      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      setProcessingId(null);
      return;
    }

    activeRef.current = true;

    setNotifications([]);
    setUnreadCount(0);
    setLoading(true);
    setError('');
    setSocketError('');

    void refreshNotifications();

    const socket = connectNotificationSocket();

    socket.on('connect', () => {
      setSocketError('');
      void refreshNotifications();
    });

    socket.on('notification:new', () => {
      void refreshNotifications();
    });

    socket.on('connect_error', () => {
      setSocketError('Real-time notifications unavailable');
    });

    return () => {
      activeRef.current = false;
      versionRef.current++;
      socket.disconnect();
    };
  }, [isAuthenticated, user?.id, refreshNotifications]);

  // Mark one notification as read
  const markRead = useCallback(
    async (id: string) => {
      if (!activeRef.current) return;

      setProcessingId(id);
      setError('');

      try {
        await markNotificationAsRead(id);
        await refreshNotifications();
      } catch {
        if (activeRef.current) {
          setError('Failed to mark notification as read');
        }
      } finally {
        if (activeRef.current) {
          setProcessingId(null);
        }
      }
    },
    [refreshNotifications],
  );

  // Mark all as read
  const markAllRead = useCallback(async () => {
    if (!activeRef.current) return;

    setProcessingId('all');
    setError('');

    try {
      await markAllNotificationsAsRead();
      await refreshNotifications();
    } catch {
      if (activeRef.current) {
        setError('Failed to mark all notifications as read');
      }
    } finally {
      if (activeRef.current) {
        setProcessingId(null);
      }
    }
  }, [refreshNotifications]);

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        error,
        socketError,
        processingId,
        refreshNotifications,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);

  if (!context) {
    throw new Error(
      'useNotifications must be used inside NotificationsProvider',
    );
  }

  return context;
}
