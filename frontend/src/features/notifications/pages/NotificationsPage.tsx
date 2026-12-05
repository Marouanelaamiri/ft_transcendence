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

import { API_BASE_URL } from '../../workspace/config/api';

type NotificationFilter = 'all' | 'unread';

// Workspace button style

const secondaryButton = `
  inline-flex min-h-10 items-center
  justify-center gap-2
  rounded-[7px]
  border border-[#465169]
  bg-[#111820] px-3 py-2
  text-[13px] font-medium text-[#F2F3F7]
  transition-colors hover:bg-[#202936]
  focus-visible:outline focus-visible:outline-2
  focus-visible:outline-[#A88AFF]
  disabled:cursor-not-allowed disabled:opacity-50
`;

// Avatar URL

function getAvatarSrc(avatarUrl: string) {
  if (avatarUrl.startsWith('/') || /^https?:\/\//i.test(avatarUrl)) {
    return avatarUrl;
  }

  return `${API_BASE_URL}/uploads/avatars/${encodeURIComponent(avatarUrl)}`;
}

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

// Notification icon

function getNotificationStyle(type: string) {
  switch (type) {
    case 'FRIEND_REQUEST_RECEIVED':
      return {
        Icon: UserPlus,
        color: 'text-[#A88AFF]',
      };

    case 'FRIEND_REQUEST_ACCEPTED':
      return {
        Icon: UserRoundCheck,
        color: 'text-[#8CDDB5]',
      };

    case 'CHAT_MESSAGE_RECEIVED':
      return {
        Icon: MessageCircle,
        color: 'text-[#A88AFF]',
      };

    default:
      return {
        Icon: Bell,
        color: 'text-[#ABB7C9]',
      };
  }
}

// Check notification date

function isToday(date: string) {
  return new Date(date).toDateString() === new Date().toDateString();
}

// Relative time

function formatNotificationDate(date: string) {
  const createdAt = new Date(date);

  const difference = Math.max(0, Date.now() - createdAt.getTime());

  const minutes = Math.floor(difference / 60_000);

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

// Notification destination

function getNotificationDestination(notification: Notification) {
  switch (notification.type) {
    case 'FRIEND_REQUEST_RECEIVED':
      return '/friends?tab=requests';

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

  // Refresh without marking all as read

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  // Sort latest notifications first

  const sortedNotifications = [...notifications].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );

  // All / Unread filter

  const visibleNotifications =
    filter === 'unread'
      ? sortedNotifications.filter((notification) => !notification.isRead)
      : sortedNotifications;

  // Today / Earlier groups

  const todayNotifications = visibleNotifications.filter((notification) =>
    isToday(notification.createdAt),
  );

  const earlierNotifications = visibleNotifications.filter(
    (notification) => !isToday(notification.createdAt),
  );

  // Mark as read and navigate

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

  // Notification row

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
          flex w-full min-w-0
          items-center gap-3
          border-b border-[#26303D]
          px-4 py-4
          text-left transition-colors
          last:border-b-0

          sm:gap-4 sm:px-5

          focus-visible:outline
          focus-visible:outline-2
          focus-visible:-outline-offset-2
          focus-visible:outline-[#8050FF]

          disabled:cursor-wait

          ${
            isUnread
              ? 'bg-[#1D2334] hover:bg-[#252C40]'
              : 'bg-[#151C24] hover:bg-[#202936]'
          }
        `}
      >
        {/* Avatar */}

        <div
          className="
            relative flex size-11 shrink-0
            items-center justify-center
            overflow-hidden rounded-full
            border border-[#354151]
            bg-[#202936]
            text-sm font-semibold
            text-[#F2F3F7]
          "
        >
          {name.charAt(0).toUpperCase() || '?'}

          {actor?.avatarUrl && (
            <img
              src={getAvatarSrc(actor.avatarUrl)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
          )}
        </div>

        {/* Notification content */}

        <div className="min-w-0 flex-1">
          <p
            className={`
              text-[13px] leading-relaxed
              [overflow-wrap:anywhere]

              ${isUnread ? 'text-[#F2F3F7]' : 'text-[#C8D1E1]'}
            `}
          >
            <span
              className="
                font-semibold text-[#F2F3F7]
              "
            >
              {name}
            </span>{' '}
            {getNotificationText(notification.type)}
          </p>

          {/* Icon and timestamp */}

          <div
            className="
              mt-1.5 flex items-center gap-2
            "
          >
            <Icon size={14} className={`shrink-0 ${color}`} />

            <time
              dateTime={notification.createdAt}
              title={new Date(notification.createdAt).toLocaleString()}
              className={`
                text-xs

                ${isUnread ? 'font-medium text-[#C6B2FF]' : 'text-[#ABB7C9]'}
              `}
            >
              {formatNotificationDate(notification.createdAt)}
            </time>
          </div>
        </div>

        {/* Unread indicator */}

        <div
          className="
            flex w-4 shrink-0
            items-center justify-center
          "
        >
          {isProcessing ? (
            <LoaderCircle size={17} className="animate-spin text-[#A88AFF]" />
          ) : isUnread ? (
            <>
              <span className="sr-only">Unread notification</span>

              <span
                className="
                  size-2.5 rounded-full
                  bg-[#8050FF]
                "
              />
            </>
          ) : null}
        </div>
      </button>
    );
  }

  return (
    <div
      className="
        mx-auto w-full min-w-0
        max-w-3xl text-[#F2F3F7]
      "
    >
      {/* Page Header */}

      <header
        className="
          mb-6 flex flex-wrap
          items-center justify-between gap-4
        "
      >
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>

          <p
            className="
              mt-2 text-[13px] text-[#ABB7C9]
            "
          >
            Stay updated with your latest activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh */}

          <button
            type="button"
            aria-label="Refresh notifications"
            title="Refresh notifications"
            disabled={loading || processingId !== null}
            onClick={() => void refreshNotifications()}
            className={`
              ${secondaryButton}
              size-10 shrink-0 !px-0
            `}
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Mark all as read */}

          <button
            type="button"
            disabled={loading || processingId !== null || unreadCount === 0}
            onClick={() => void markAllRead()}
            className={secondaryButton}
          >
            {processingId === 'all' ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <CheckCheck size={17} />
            )}
            Mark all as read
          </button>
        </div>
      </header>

      {/* All / Unread Filters */}

      <div className="mb-5 flex items-center gap-2">
        <button
          type="button"
          aria-pressed={filter === 'all'}
          onClick={() => setFilter('all')}
          className={`
            rounded-[7px] border
            px-4 py-2
            text-[13px] font-medium
            transition-colors

            focus-visible:outline
            focus-visible:outline-2
            focus-visible:outline-[#A88AFF]

            ${
              filter === 'all'
                ? 'border-[#55418C] bg-[#30265C] text-[#D9C9FF]'
                : 'border-[#354151] bg-[#192029] text-[#ABB7C9] hover:bg-[#202936]'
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
            rounded-[7px] border
            px-4 py-2
            text-[13px] font-medium
            transition-colors

            focus-visible:outline
            focus-visible:outline-2
            focus-visible:outline-[#A88AFF]

            ${
              filter === 'unread'
                ? 'border-[#55418C] bg-[#30265C] text-[#D9C9FF]'
                : 'border-[#354151] bg-[#192029] text-[#ABB7C9] hover:bg-[#202936]'
            }
          `}
        >
          Unread
          {unreadCount > 0 && (
            <span
              className="
                rounded-full
                bg-[#30265C]
                px-2 py-0.5
                text-[11px] font-semibold
                text-[#D9C9FF]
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
            items-center justify-between gap-3
            rounded-lg border border-[#59303E]
            bg-[#22191F]
            p-3 text-[13px]
            text-[#FF777C]
          "
        >
          <span>{error}</span>

          <button
            type="button"
            disabled={processingId !== null}
            onClick={() => void refreshNotifications()}
            className="
              font-medium hover:underline
              disabled:opacity-50
            "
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
            rounded-lg border border-[#FFD589]/20
            bg-[#3B2F1B]
            p-3 text-[13px] text-[#FFD589]
          "
        >
          <WifiOff size={17} className="shrink-0" />

          {socketError}
        </div>
      )}

      {/* Single Notifications List */}

      <section
        aria-label="Notifications feed"
        className="
          overflow-hidden rounded-xl
          border border-[#354151]
          bg-[#151C24]
        "
      >
        {/* Loading */}

        {loading && (
          <div
            role="status"
            className="
              flex items-center justify-center
              gap-3 py-14 text-sm text-[#ABB7C9]
            "
          >
            <LoaderCircle size={20} className="animate-spin text-[#A88AFF]" />
            Loading notifications...
          </div>
        )}

        {/* Empty state */}

        {!loading && !error && visibleNotifications.length === 0 && (
          <div
            className="
                flex flex-col items-center
                justify-center gap-3
                px-5 py-14 text-center
              "
          >
            <div
              className="
                  mb-2 flex size-16
                  items-center justify-center
                  rounded-full bg-[#202936]
                "
            >
              <Bell size={28} className="text-[#A88AFF]" />
            </div>

            <h2 className="text-lg font-semibold">
              {filter === 'unread' && unreadCount > 0
                ? 'No recent unread notifications'
                : "You're all caught up!"}
            </h2>

            <p
              className="
                  max-w-xs text-[13px]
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
                className={`${secondaryButton} mt-2`}
              >
                View all notifications
              </button>
            )}
          </div>
        )}

        {/* Today */}

        {!loading && todayNotifications.length > 0 && (
          <section aria-labelledby="today-heading">
            <h2
              id="today-heading"
              className="
                  border-b border-[#354151]
                  bg-[#121A23]
                  px-4 py-3
                  text-[13px] font-semibold
                  sm:px-5
                "
            >
              Today
            </h2>

            {todayNotifications.map(renderNotification)}
          </section>
        )}

        {/* Earlier */}

        {!loading && earlierNotifications.length > 0 && (
          <section
            aria-labelledby="earlier-heading"
            className={
              todayNotifications.length > 0 ? 'border-t border-[#354151]' : ''
            }
          >
            <h2
              id="earlier-heading"
              className="
                  border-b border-[#354151]
                  bg-[#121A23]
                  px-4 py-3
                  text-[13px] font-semibold
                  sm:px-5
                "
            >
              Earlier
            </h2>

            {earlierNotifications.map(renderNotification)}
          </section>
        )}
      </section>

      {/* Footer count */}

      {!loading && (
        <p className="mt-4 text-[13px] text-[#ABB7C9]">
          {visibleNotifications.length}{' '}
          {visibleNotifications.length === 1 ? 'notification' : 'notifications'}
        </p>
      )}
    </div>
  );
}
