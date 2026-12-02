
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MessagesSquare,
  MessageCircle,
  ChevronRight,
  RefreshCw,
  UsersRound,
  WifiOff,
} from 'lucide-react';

import { useAuth } from '../../../context/AuthContext';
import { useChatInbox } from '../context/ChatInboxContext';

export default function MessagesPage() {
  const { user } = useAuth();

  const {
    conversations,
    unreadCounts,
    totalUnread,
    loading,
    error,
    socketError,
    refreshInbox,
  } = useChatInbox();

  useEffect(() => {
    void refreshInbox();
  }, [refreshInbox]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-[#F2F3F7]">
      {/* Page header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#493777] bg-[#382765]">
            <MessagesSquare
              size={23}
              className="text-[#C4AEFF]"
            />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Messages
            </h1>
            <p className="mt-1 text-sm text-[#ABB7C9]">
              Stay connected with your friends.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refreshInbox()}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#334155] bg-[#1A2430] px-4 text-sm font-medium text-[#C8D1E1] transition hover:bg-[#26303D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#26303D] bg-[#151C26] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#ABB7C9]">
              Conversations
            </p>
            <MessageCircle
              size={19}
              className="text-[#A88AFF]"
            />
          </div>

          <p className="mt-2 text-3xl font-bold">
            {conversations.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#493777] bg-[#201B33] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#C4AEFF]">
              Unread Messages
            </p>
            <MessagesSquare
              size={19}
              className="text-[#A88AFF]"
            />
          </div>

          <p className="mt-2 text-3xl font-bold text-[#C4AEFF]">
            {totalUnread}
          </p>
        </div>
      </div>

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
          <WifiOff size={17} />
          {socketError}
        </div>
      )}

      {/* Conversations */}
      <section className="overflow-hidden rounded-2xl border border-[#26303D] bg-[#151C26]">
        <div className="flex items-center justify-between border-b border-[#26303D] p-5">
          <div>
            <h2 className="text-lg font-semibold">
              Your Conversations
            </h2>
            <p className="mt-1 text-sm text-[#ABB7C9]">
              Open a conversation to read and reply.
            </p>
          </div>

          <span className="rounded-full bg-[#2B2358] px-3 py-1 text-xs font-semibold text-[#C4AEFF]">
            {conversations.length}
          </span>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {loading && (
            <div
              role="status"
              className="py-8 text-center text-sm text-[#ABB7C9]"
            >
              Loading conversations...
            </div>
          )}

          {!loading &&
            !error &&
            conversations.length === 0 && (
              <div className="py-12 text-center">
                <UsersRound
                  size={38}
                  className="mx-auto mb-4 text-[#718096]"
                />

                <h3 className="text-base font-semibold">
                  No conversations yet
                </h3>

                <p className="mt-2 text-sm text-[#ABB7C9]">
                  Connect with friends to start chatting.
                </p>

                <Link
                  to="/friends"
                  className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#A88AFF] px-5 text-sm font-semibold text-[#0D1117] transition hover:bg-[#C4AEFF]"
                >
                  <UsersRound size={17} />
                  Find Friends
                </Link>
              </div>
            )}

          {!loading &&
            user &&
            conversations.map((conversation) => {
              const otherUser =
                conversation.userAId === user.id
                  ? conversation.userB
                  : conversation.userA;

              const unread =
                unreadCounts[conversation.id];

              return (
                <Link
                  key={conversation.id}
                  to={`/messages/${conversation.id}`}
                  className="group flex items-center gap-4 rounded-xl border border-[#26303D] bg-[#101721] p-4 text-[#F2F3F7] no-underline transition hover:border-[#493777] hover:bg-[#1A2430] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF]"
                >
                  {/* Avatar */}
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#493777] bg-[#382765] text-base font-semibold text-[#C4AEFF]">
                    {otherUser.avatarUrl ? (
                      <img
                        src={otherUser.avatarUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      otherUser.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  {/* Conversation details */}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold">
                      {otherUser.name}
                    </h3>

                    <p className="mt-1 text-xs text-[#ABB7C9]">
                      {unread == null
                        ? 'Unread count unavailable'
                        : unread > 0
                          ? `${unread} unread messages`
                          : 'All messages read'}
                    </p>
                  </div>

                  {/* Unread badge */}
                  {unread != null && unread > 0 && (
                    <span className="flex min-w-7 items-center justify-center rounded-full bg-[#A88AFF] px-2 py-1 text-xs font-bold text-[#0D1117]">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}

                  <ChevronRight
                    size={19}
                    className="shrink-0 text-[#718096] transition group-hover:translate-x-1 group-hover:text-[#C4AEFF]"
                  />
                </Link>
              );
            })}
        </div>
      </section>
    </div>
  );
}
