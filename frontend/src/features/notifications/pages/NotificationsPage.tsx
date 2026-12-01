import { useNotifications } from '../context/NotificationsContext';
import { useEffect, useRef } from 'react';
import type { Notification } from '../services/notificationsService';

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
  const {
    notifications,
    unreadCount,
    loading,
    error,
    socketError,
    processingId,
    refreshNotifications,
    markRead,
    markAllRead,
  } = useNotifications();

  const autoMarkedRef = useRef(false);

  useEffect(() => {
    if (loading || error || autoMarkedRef.current) {
      return;
    }

    autoMarkedRef.current = true;

    if (unreadCount > 0) {
      void markAllRead();
    }
  }, [loading, error, unreadCount, markAllRead]);

  return (
    <div>
      <h1>Notifications</h1>

      <p>Unread notifications: {unreadCount}</p>

      <button
        type="button"
        onClick={() => void refreshNotifications()}
        disabled={loading}
      >
        Refresh
      </button>

      <button
        type="button"
        onClick={() => void markAllRead()}
        disabled={loading || processingId !== null || unreadCount === 0}
      >
        {processingId === 'all' ? 'Updating...' : 'Mark All as Read'}
      </button>

      {loading && <p>Loading notifications...</p>}

      {error && <p role="alert">{error}</p>}

      {socketError && <p role="status">{socketError}</p>}

      {!loading && !error && notifications.length === 0 && (
        <p>No notifications yet</p>
      )}

      {!loading &&
        notifications.map((notification) => (
          <div key={notification.id}>
            <p>{getNotificationText(notification)}</p>

            <small>{new Date(notification.createdAt).toLocaleString()}</small>

            <p>{notification.isRead ? 'Read' : 'Unread'}</p>

            {!notification.isRead && (
              <button
                type="button"
                disabled={processingId !== null}
                onClick={() => void markRead(notification.id)}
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
