
import { useEffect, useState } from 'react';

import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type Notification,
} from '../services/notificationsService';

import { connectNotificationSocket } from '../services/notificationSocket';

// Convert notification type to readable text
function getNotificationText(notification: Notification) {
  const name = notification.actor?.name ?? 'Someone';

  switch (notification.type) {
    case 'FRIEND_REQUEST_RECEIVED':
      return `${name} sent you a friend request`;

    case 'FRIEND_REQUEST_ACCEPTED':
      return `${name} accepted your friend request`;

    case 'CHAT_MESSAGE_RECEIVED':
      return `${name} sent you a message`;

    default:
      return 'You have a new notification';
  }
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketError, setSocketError] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Load notifications + connect Socket.IO
  useEffect(() => {
    let active = true;
    let requestVersion = 0;

    async function loadNotifications() {
      const version = ++requestVersion;

      try {
        const [data, count] = await Promise.all([
          getNotifications(),
          getUnreadCount(),
        ]);

        if (!active || version !== requestVersion) return;

        setNotifications(data);
        setUnreadCount(count.unreadCount);
        setError('');
      } catch {
        if (active && version === requestVersion) {
          setError('Failed to load notifications');
        }
      } finally {
        if (active && version === requestVersion) {
          setLoading(false);
        }
      }
    }

    // First load
    void loadNotifications();

    // Socket connection
    const socket = connectNotificationSocket();

    socket.on('connect', () => {
      if (!active) return;

      setSocketError('');
      void loadNotifications();
    });

    // New notification from backend
    socket.on('notification:new', () => {
      if (!active) return;

      void loadNotifications();
    });

    socket.on('connect_error', () => {
      if (active) {
        setSocketError('Real-time connection unavailable');
      }
    });

    // Cleanup
    return () => {
      active = false;
      socket.disconnect();
    };
  }, []);

  // Mark one notification as read
  async function handleMarkRead(notification: Notification) {
    if (processingId !== null || notification.isRead) return;

    setProcessingId(notification.id);
    setError('');

    try {
      await markNotificationAsRead(notification.id);

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, isRead: true }
            : item,
        ),
      );

      // Refresh unread count from backend
      const count = await getUnreadCount();
      setUnreadCount(count.unreadCount);
    } catch {
      setError('Failed to update notification');
    } finally {
      setProcessingId(null);
    }
  }

  // Mark every notification as read
  async function handleMarkAllRead() {
    if (processingId !== null) return;

    setProcessingId('all');
    setError('');

    try {
      await markAllNotificationsAsRead();

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
        })),
      );

      setUnreadCount(0);
    } catch {
      setError('Failed to mark all as read');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div>
      <h1>Notifications</h1>

      <p>Unread notifications: {unreadCount}</p>

      <button
        type="button"
        onClick={handleMarkAllRead}
        disabled={loading || processingId !== null || unreadCount === 0}
      >
        {processingId === 'all'
          ? 'Updating...'
          : 'Mark All as Read'}
      </button>

      {loading && <p>Loading notifications...</p>}

      {error && <p>{error}</p>}

      {socketError && <p>{socketError}</p>}

      {!loading && !error && notifications.length === 0 && (
        <p>No notifications yet</p>
      )}

      {notifications.map((notification) => (
        <div key={notification.id}>
          <p>{getNotificationText(notification)}</p>

          <small>
            {new Date(notification.createdAt).toLocaleString()}
          </small>

          <p>
            {notification.isRead ? 'Read' : 'Unread'}
          </p>

          {!notification.isRead && (
            <button
              type="button"
              disabled={processingId !== null}
              onClick={() => handleMarkRead(notification)}
            >
              {processingId === notification.id
                ? 'Updating...'
                : 'Mark as Read'}
            </button>
          )}

          <hr />
        </div>
      ))}
    </div>
  );
}
