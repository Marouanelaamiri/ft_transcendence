import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Bell,
  UserPlus,
  UserRoundCheck,
  MessageCircle,
  CheckCheck,
  RefreshCw,
  LoaderCircle,
  WifiOff,
} from 'lucide-react';

import { useNotifications } from '../context/NotificationsContext';

import type { Notification } from '../services/notificationsService';

type NotificationFilter = 'all' | 'unread';

// Notification description
function getNotificationText(type: string) {
  switch (type) {
    case 'FRIEND_REQUEST_RECEIVED':
      return 'sent you a friend request.';

    case 'FRIEND_REQUEST_ACCEPTED':
      return 'accepted your friend request.';

    case 'CHAT_MESSAGE_RECEIVED':
      return 'sent you a message.';

    default:
      return 'sent you a notification.';
  }
}

// Notification icon and color
function getNotificationStyle(type: string) {
  switch (type) {
    case 'FRIEND_REQUEST_RECEIVED':
      return {
        Icon: UserPlus,
        color: 'bg-blue-500',
      };

    case 'FRIEND_REQUEST_ACCEPTED':
      return {
        Icon: UserRoundCheck,
        color: 'bg-green-500',
      };

    case 'CHAT_MESSAGE_RECEIVED':
      return {
        Icon: MessageCircle,
        color: 'bg-[#8B5CF6]',
      };

    default:
      return {
        Icon: Bell,
        color: 'bg-slate-500',
      };
  }
}

// Check whether notification was created today
function isToday(date: string) {
  return new Date(date).toDateString() === new Date().toDateString();
}

// Relative date formatting
function formatNotificationDate(date: string) {
  const createdAt = new Date(date);
  const now = new Date();

  const difference = Math.max(0, now.getTime() - createdAt.getTime());

  const minutes = Math.floor(difference / (1000 * 60));

  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) {
    return 'Just now';
  }

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  }

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  if (days < 7) {
    return `${days} day${days === 1 ? '' : 's'} ago`;
  }

  return createdAt.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Navigation destination
function getNotificationDestination(notification: Notification) {
  switch (notification.type) {
    case 'FRIEND_REQUEST_RECEIVED':
    case 'FRIEND_REQUEST_ACCEPTED':
      return '/friends';

    case 'CHAT_MESSAGE_RECEIVED':
      return notification.referenceId
        ? `/messages/${encodeURIComponent(notification.referenceId)}`
        : '/messages';

    default:
      return null;
  }
}

export default function NotificationsPage() {
  const navigate = useNavigate();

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

  const [filter, setFilter] = useState<NotificationFilter>('all');

  // Refresh without automatically marking as read
  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  // Sort latest notifications first
  const sortedNotifications = [...notifications].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );

  // Apply All / Unread filter
  const visibleNotifications =
    filter === 'unread'
      ? sortedNotifications.filter((notification) => !notification.isRead)
      : sortedNotifications;

  // Group notifications
  const todayNotifications = visibleNotifications.filter((notification) =>
    isToday(notification.createdAt),
  );

  const earlierNotifications = visibleNotifications.filter(
    (notification) => !isToday(notification.createdAt),
  );

  // Open notification and mark it as read
  async function handleOpenNotification(notification: Notification) {
    if (processingId !== null) {
      return;
    }

    if (!notification.isRead) {
      await markRead(notification.id);
    }

    const destination = getNotificationDestination(notification);

    if (destination) {
      navigate(destination);
    }
  }

  // Render a notification row
  function renderNotification(notification: Notification) {
    const { Icon, color } = getNotificationStyle(notification.type);

    const actor = notification.actor;
    const name = actor?.name ?? 'Someone';

    const isUnread = !notification.isRead;

    const isProcessing = processingId === notification.id;

    return (
      <button
        key={notification.id}
        type="button"
        disabled={processingId !== null}
        onClick={() => void handleOpenNotification(notification)}
        className={`
          group flex w-full min-w-0
          items-center gap-3
          rounded-xl px-3 py-3
          text-left transition-colors

          sm:gap-4 sm:px-4

          focus-visible:outline
          focus-visible:outline-2
          focus-visible:outline-[#A88AFF]

          disabled:cursor-wait

          ${isUnread ? 'bg-[#211D35] hover:bg-[#2B2542]' : 'hover:bg-[#1E2733]'}
        `}
      >
        {/* Avatar */}
        <div className="relative h-14 w-14 shrink-0 sm:h-16 sm:w-16">
          <div
            className="
            flex h-full w-full
            items-center justify-center
            overflow-hidden rounded-full
            bg-[#382765]
            text-lg font-semibold text-[#C4AEFF]
          "
          >
            {actor?.avatarUrl ? (
              <img
                src={actor.avatarUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              name.charAt(0).toUpperCase()
            )}
          </div>

          {/* Notification Type Icon */}
          <div
            className={`
              absolute -bottom-0.5 -right-0.5
              flex h-7 w-7
              items-center justify-center
              rounded-full
              border-[3px] border-[#151C26]
              text-white
              ${color}
            `}
          >
            <Icon size={14} strokeWidth={2.5} />
          </div>
        </div>

        {/* Notification Content */}
        <div className="min-w-0 flex-1">
          <p
            className={`
              text-sm leading-relaxed
              [overflow-wrap:anywhere]
              ${isUnread ? 'text-[#F2F3F7]' : 'text-[#C8D1E1]'}
            `}
          >
            <span className="font-semibold text-[#F2F3F7]">{name}</span>{' '}
            {getNotificationText(notification.type)}
          </p>

          {/* Timestamp */}
          <time
            dateTime={notification.createdAt}
            title={new Date(notification.createdAt).toLocaleString()}
            className={`
              mt-1 block text-xs

              ${isUnread ? 'font-medium text-[#C4AEFF]' : 'text-[#8B98AB]'}
            `}
          >
            {formatNotificationDate(notification.createdAt)}
          </time>
        </div>

        {/* Unread Indicator */}
        <div className="flex w-4 shrink-0 items-center justify-center">
          {isProcessing ? (
            <LoaderCircle size={17} className="animate-spin text-[#A88AFF]" />
          ) : isUnread ? (
            <>
              <span className="sr-only">Unread notification</span>

              <span className="h-2.5 w-2.5 rounded-full bg-[#A88AFF]" />
            </>
          ) : null}
        </div>
      </button>
    );
  }

  return (
    <div
      className="
      mx-auto w-full min-w-0 max-w-3xl
      text-[#F2F3F7]
    "
    >
      {/* Main Notifications Container */}
      <section
        className="
        overflow-hidden rounded-2xl
        bg-[#151C26]
        px-3 py-5
        sm:px-6 sm:py-6
      "
      >
        {/* Page Header */}
        <header
          className="
          mb-5 flex flex-wrap
          items-center justify-between gap-3
        "
        >
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>

          <div className="flex items-center gap-2">
            {/* Refresh */}
            <button
              type="button"
              onClick={() => void refreshNotifications()}
              disabled={loading || processingId !== null}
              title="Refresh notifications"
              aria-label="Refresh notifications"
              className="
                flex h-9 w-9 shrink-0
                items-center justify-center
                rounded-full
                text-[#ABB7C9]
                transition-colors
                hover:bg-[#26303D]
                hover:text-white
                focus-visible:outline
                focus-visible:outline-2
                focus-visible:outline-[#A88AFF]
                disabled:opacity-40
              "
            >
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            </button>

            {/* Mark All as Read */}
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={loading || processingId !== null || unreadCount === 0}
              className="
                inline-flex min-h-9
                items-center gap-2
                rounded-lg px-3 py-2
                text-xs font-semibold
                text-[#C4AEFF]
                transition-colors
                hover:bg-[#2B2358]
                focus-visible:outline
                focus-visible:outline-2
                focus-visible:outline-[#A88AFF]
                disabled:cursor-not-allowed
                disabled:opacity-40
                sm:text-sm
              "
            >
              {processingId === 'all' ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <CheckCheck size={17} />
              )}
              Mark all as read
            </button>
          </div>
        </header>

        {/* All / Unread Filters */}
        <div className="mb-6 flex items-center gap-2">
          <button
            type="button"
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`
              rounded-full px-4 py-2
              text-sm font-semibold
              transition-colors
              focus-visible:outline
              focus-visible:outline-2
              focus-visible:outline-[#A88AFF]

              ${
                filter === 'all'
                  ? 'bg-[#382765] text-[#C4AEFF]'
                  : 'text-[#ABB7C9] hover:bg-[#26303D]'
              }
            `}
          >
            All
          </button>

          <button
            type="button"
            aria-pressed={filter === 'unread'}
            onClick={() => setFilter('unread')}
            className={`
              inline-flex items-center gap-2
              rounded-full px-4 py-2
              text-sm font-semibold
              transition-colors
              focus-visible:outline
              focus-visible:outline-2
              focus-visible:outline-[#A88AFF]

              ${
                filter === 'unread'
                  ? 'bg-[#382765] text-[#C4AEFF]'
                  : 'text-[#ABB7C9] hover:bg-[#26303D]'
              }
            `}
          >
            Unread
            {unreadCount > 0 && (
              <span
                className="
                rounded-full
                bg-[#A88AFF]
                px-1.5 py-0.5
                text-[10px] font-bold
                text-[#0D1117]
              "
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* API Error */}
        {error && (
          <div
            role="alert"
            className="
              mb-4 flex flex-wrap
              items-center justify-between gap-2
              rounded-lg bg-red-500/10
              px-3 py-3
              text-sm text-red-300
            "
          >
            <span>{error}</span>

            <button
              type="button"
              onClick={() => void refreshNotifications()}
              disabled={processingId !== null}
              className="text-xs font-semibold hover:underline disabled:opacity-50"
            >
              Try again
            </button>
          </div>
        )}

        {/* Socket Error */}
        {socketError && (
          <div
            role="status"
            className="
              mb-4 flex items-center gap-2
              rounded-lg bg-amber-500/10
              px-3 py-3
              text-xs text-amber-200
            "
          >
            <WifiOff size={16} className="shrink-0" />

            {socketError}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div
            role="status"
            className="
              flex items-center justify-center
              gap-2 py-16
              text-sm text-[#ABB7C9]
            "
          >
            <LoaderCircle size={21} className="animate-spin text-[#A88AFF]" />
            Loading notifications...
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && visibleNotifications.length === 0 && (
          <div
            className="
              flex flex-col items-center
              justify-center px-4 py-16
              text-center
            "
          >
            <div
              className="
                mb-5 flex h-20 w-20
                items-center justify-center
                rounded-full bg-[#201B33]
              "
            >
              <Bell size={34} strokeWidth={1.5} className="text-[#A88AFF]" />
            </div>

            <h2 className="text-lg font-semibold">
              {filter === 'unread' && unreadCount > 0
                ? 'No recent unread notifications'
                : "You're all caught up!"}
            </h2>

            <p
              className="
                mt-2 max-w-xs text-sm
                leading-relaxed text-[#ABB7C9]
              "
            >
              {filter === 'unread'
                ? unreadCount > 0
                  ? 'Older unread notifications are outside the recent list.'
                  : 'You have no unread notifications.'
                : 'Your notifications will appear here when something new happens.'}
            </p>

            {filter === 'unread' && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="
                    mt-5 rounded-full
                    bg-[#2B2358] px-5 py-2
                    text-sm font-medium
                    text-[#C4AEFF]
                    transition-colors
                    hover:bg-[#382765]
                  "
              >
                View all notifications
              </button>
            )}
          </div>
        )}

        {/* Today Notifications */}
        {!loading && todayNotifications.length > 0 && (
          <section aria-labelledby="today-notifications" className="mb-6">
            <h2
              id="today-notifications"
              className="mb-3 px-3 text-base font-semibold"
            >
              Today
            </h2>

            <div className="space-y-1">
              {todayNotifications.map(renderNotification)}
            </div>
          </section>
        )}

        {/* Earlier Notifications */}
        {!loading && earlierNotifications.length > 0 && (
          <section aria-labelledby="earlier-notifications">
            <h2
              id="earlier-notifications"
              className="mb-3 px-3 text-base font-semibold"
            >
              Earlier
            </h2>

            <div className="space-y-1">
              {earlierNotifications.map(renderNotification)}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}
