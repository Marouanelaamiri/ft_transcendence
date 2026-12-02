import { useEffect, useRef } from 'react';

import {
  Bell,
  BellRing,
  UserPlus,
  UserRoundCheck,
  MessageCircle,
  Check,
  CheckCheck,
  RefreshCw,
  Inbox,
  LoaderCircle,
  WifiOff,
} from 'lucide-react';

import { useNotifications } from '../context/NotificationsContext';

import type { Notification } from '../services/notificationsService';

// Notification text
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

// Different icon for each notification type
function getNotificationIcon(type: string) {
  switch (type) {
    case 'FRIEND_REQUEST_RECEIVED':
      return UserPlus;

    case 'FRIEND_REQUEST_ACCEPTED':
      return UserRoundCheck;

    case 'CHAT_MESSAGE_RECEIVED':
      return MessageCircle;

    default:
      return Bell;
  }
}

// Date formatting
function formatNotificationDate(date: string) {
  return new Date(date).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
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

  // Automatically mark notifications as read
  // when visiting the page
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-[#F2F3F7]">
      {/* Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#493777] bg-[#382765]">
            <Bell size={23} className="text-[#C4AEFF]" />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>

            <p className="mt-1 text-sm text-[#ABB7C9]">
              Stay updated with your latest activity.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Refresh */}
          <button
            type="button"
            onClick={() => void refreshNotifications()}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#334155] bg-[#1A2430] px-4 text-sm font-medium text-[#C8D1E1] transition hover:bg-[#26303D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          {/* Mark All Read */}
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={loading || processingId !== null || unreadCount === 0}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#A88AFF] px-4 text-sm font-semibold text-[#0D1117] transition hover:bg-[#C4AEFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processingId === 'all' ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <CheckCheck size={17} />
            )}

            {processingId === 'all' ? 'Updating...' : 'Mark All Read'}
          </button>
        </div>
      </header>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Total Notifications */}
        <div className="rounded-2xl border border-[#26303D] bg-[#151C26] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#ABB7C9]">Recent Notifications</p>

            <Bell size={19} className="text-[#A88AFF]" />
          </div>

          <p className="mt-2 text-3xl font-bold">{notifications.length}</p>
        </div>

        {/* Unread Notifications */}
        <div className="rounded-2xl border border-[#493777] bg-[#201B33] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#C4AEFF]">Unread Notifications</p>

            <BellRing size={19} className="text-[#A88AFF]" />
          </div>

          <p className="mt-2 text-3xl font-bold text-[#C4AEFF]">
            {unreadCount}
          </p>
        </div>
      </div>

      {/* Errors */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {socketError && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200"
        >
          <WifiOff size={18} />
          {socketError}
        </div>
      )}

      {/* Notifications List */}
      <section className="overflow-hidden rounded-2xl border border-[#26303D] bg-[#151C26]">
        {/* Section Header */}
        <div className="flex items-center justify-between border-b border-[#26303D] p-5">
          <div>
            <h2 className="text-lg font-semibold">Recent Activity</h2>

            <p className="mt-1 text-sm text-[#ABB7C9]">
              Your latest updates and interactions.
            </p>
          </div>

          <span className="rounded-full bg-[#2B2358] px-3 py-1 text-xs font-semibold text-[#C4AEFF]">
            {notifications.length}
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 py-12 text-sm text-[#ABB7C9]"
          >
            <LoaderCircle size={21} className="animate-spin text-[#C4AEFF]" />
            Loading notifications...
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && notifications.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2B2358]">
              <Inbox size={30} className="text-[#C4AEFF]" />
            </div>

            <h3 className="text-base font-semibold">You're all caught up!</h3>

            <p className="mt-2 max-w-sm text-sm text-[#ABB7C9]">
              Your notifications will appear here when something new happens.
            </p>
          </div>
        )}

        {/* Notification Cards */}
        {!loading && notifications.length > 0 && (
          <div className="space-y-3 p-4 sm:p-5">
            {notifications.map((notification) => {
              const NotificationIcon = getNotificationIcon(notification.type);

              const actor = notification.actor;

              return (
                <article
                  key={notification.id}
                  className={`
                    rounded-xl border p-4
                    transition-colors
                    ${
                      notification.isRead
                        ? 'border-[#26303D] bg-[#101721]'
                        : 'border-[#493777] bg-[#201B33]'
                    }
                  `}
                >
                  <div className="flex items-start gap-4">
                    {/* Avatar or Notification Icon */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#493777] bg-[#382765] text-[#C4AEFF]">
                      {actor?.avatarUrl ? (
                        <img
                          src={actor.avatarUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <NotificationIcon size={23} />
                      )}
                    </div>

                    {/* Notification Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-medium leading-relaxed text-[#F2F3F7]">
                          {getNotificationText(notification)}
                        </p>

                        {/* Read Status */}
                        <span
                          className={`
                            inline-flex shrink-0 items-center gap-1
                            rounded-full px-2.5 py-1 text-xs font-medium
                            ${
                              notification.isRead
                                ? 'bg-[#26303D] text-[#ABB7C9]'
                                : 'bg-[#382765] text-[#C4AEFF]'
                            }
                          `}
                        >
                          {notification.isRead ? (
                            <>
                              <Check size={13} />
                              Read
                            </>
                          ) : (
                            <>
                              <span className="h-1.5 w-1.5 rounded-full bg-[#C4AEFF]" />
                              New
                            </>
                          )}
                        </span>
                      </div>

                      {/* Timestamp */}
                      <time
                        dateTime={notification.createdAt}
                        className="mt-2 block text-xs text-[#ABB7C9]"
                      >
                        {formatNotificationDate(notification.createdAt)}
                      </time>

                      {/* Mark Single Notification */}
                      {!notification.isRead && (
                        <button
                          type="button"
                          onClick={() => void markRead(notification.id)}
                          disabled={processingId !== null}
                          className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#493777] bg-[#2B2358] px-3 text-xs font-medium text-[#C4AEFF] transition hover:bg-[#382765] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {processingId === notification.id ? (
                            <LoaderCircle size={14} className="animate-spin" />
                          ) : (
                            <Check size={14} />
                          )}

                          {processingId === notification.id
                            ? 'Updating...'
                            : 'Mark as Read'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
