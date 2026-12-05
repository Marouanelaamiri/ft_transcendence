import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../workspace/config/api';
import defaultAvatar from '../../../assets/default-avatar.png';

import {
  Search,
  MessagesSquare,
  MessageCircle,
  LoaderCircle,
  UsersRound,
  Lock,
} from 'lucide-react';

import { useAuth } from '../../../context/AuthContext';
import { useChatInbox } from '../context/ChatInboxContext';
import { getFriends } from '../../friends/services/friendsService';
import { createConversation, type LastMessage } from '../services/chatService';

interface Friend {
  friendshipId: string;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

interface ConversationListProps {
  selectedId?: string;
}

interface ChatListItem {
  userId: string;
  name: string;
  avatarUrl: string | null;
  conversationId?: string;
  unread: number | null;
  lastMessage: LastMessage | null;
  lastActivityAt?: string;
  isFriend: boolean;
}

function formatConversationTime(date: string) {
  const messageDate = new Date(date);
  const today = new Date();

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (messageDate.toDateString() === today.toDateString()) {
    return messageDate.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  if (messageDate.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }

  return messageDate.toLocaleDateString([], {
    day: '2-digit',
    month: 'short',
  });
}

export default function ConversationList({
  selectedId,
}: ConversationListProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    conversations,
    unreadCounts,
    totalUnread,
    loading,
    error,
    socketError,
    onlineUserIds,
    friendshipRevision,
    refreshInbox,
  } = useChatInbox();

  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendsError, setFriendsError] = useState('');

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const [openingId, setOpeningId] = useState<string | null>(null);

  const [openError, setOpenError] = useState('');

  // Load all friends
  useEffect(() => {
    if (!user?.id) return;

    let active = true;
    let version = 0;

    async function loadFriends() {
      const currentVersion = ++version;

      setFriendsLoading(true);

      try {
        const data: Friend[] = await getFriends();

        if (!active || currentVersion !== version) return;

        setFriends(data);
        setFriendsError('');
      } catch {
        if (active && currentVersion === version) {
          setFriendsError('Failed to load friends');
        }
      } finally {
        if (active && currentVersion === version) {
          setFriendsLoading(false);
        }
      }
    }

    void loadFriends();

    window.addEventListener('focus', loadFriends);

    return () => {
      active = false;
      window.removeEventListener('focus', loadFriends);
    };
  }, [user?.id, friendshipRevision]);

  // Existing conversations
  // Existing conversations sorted by latest activity
  const chatItems: ChatListItem[] = conversations
    .map((conversation) => {
      const otherUser =
        conversation.userAId === user?.id
          ? conversation.userB
          : conversation.userA;

      return {
        userId: otherUser?.id ?? `deleted:${conversation.id}`,
        name: otherUser?.name ?? 'Deleted user',
        avatarUrl: otherUser?.avatarUrl ?? null,
        conversationId: conversation.id,
        unread: unreadCounts[conversation.id] ?? null,
        lastMessage: conversation.lastMessage ?? null,
        lastActivityAt:
          conversation.lastMessage?.createdAt ?? conversation.createdAt,
        isFriend: otherUser !== null && conversation.isFriend,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.lastActivityAt).getTime() -
        new Date(a.lastActivityAt).getTime(),
    );

  // Search all friends, even without conversation
  const searchText = query.trim().toLowerCase();
  const isSearching = searchText.length > 0;

  const searchResults: ChatListItem[] = friends
    .filter((friend) => friend.user.name.toLowerCase().includes(searchText))
    .map((friend) => {
      const existingChat = chatItems.find(
        (chat) => chat.userId === friend.user.id,
      );

      return {
        userId: friend.user.id,
        name: friend.user.name,
        avatarUrl: friend.user.avatarUrl,
        conversationId: existingChat?.conversationId,
        unread: existingChat?.unread ?? null,
        lastMessage: existingChat?.lastMessage ?? null,
        lastActivityAt: existingChat?.lastActivityAt,
        isFriend: existingChat?.isFriend ?? true,
      };
    });

  // Decide which list to display
  const visibleItems = isSearching
    ? searchResults
    : filter === 'unread'
      ? chatItems.filter((chat) => (chat.unread ?? 0) > 0)
      : chatItems;

  const listLoading = isSearching ? friendsLoading || loading : loading;

  // Open existing or create new conversation
  async function handleOpenChat(item: ChatListItem) {
    if (openingId !== null) return;

    setOpenError('');

    if (item.conversationId) {
      navigate(`/messages/${item.conversationId}`);
      setQuery('');
      return;
    }

    setOpeningId(item.userId);

    try {
      const conversation = await createConversation(item.userId);

      navigate(`/messages/${conversation.id}`);

      setQuery('');

      void refreshInbox();
    } catch {
      setOpenError('Failed to open conversation');
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-[#151C26] text-[#F2F3F7]">
      {/* Header */}
      <div className="shrink-0 space-y-4 border-b border-[#26303D] p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Messages</h1>

          <MessagesSquare size={22} className="text-[#A88AFF]" />
        </div>

        {/* Search all friends */}
        <div className="flex items-center gap-2 rounded-xl border border-[#26303D] bg-[#0D1117] px-3 focus-within:border-[#A88AFF]">
          <Search size={18} className="shrink-0 text-[#718096]" />

          <input
            type="search"
            aria-label="Search friends"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search friends..."
            className="h-11 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-[#718096]"
          />
        </div>

        {/* Filters */}
        {!isSearching && (
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                filter === 'all'
                  ? 'bg-[#382765] text-[#C4AEFF]'
                  : 'bg-[#242C39] text-[#ABB7C9]'
              }`}
            >
              All
            </button>

            <button
              type="button"
              aria-pressed={filter === 'unread'}
              onClick={() => setFilter('unread')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                filter === 'unread'
                  ? 'bg-[#382765] text-[#C4AEFF]'
                  : 'bg-[#242C39] text-[#ABB7C9]'
              }`}
            >
              Unread ({totalUnread})
            </button>
          </div>
        )}
      </div>

      {/* Errors */}
      {(error || openError || socketError || (isSearching && friendsError)) && (
        <div
          role="alert"
          className="shrink-0 space-y-1 p-3 text-xs text-red-300"
        >
          {error && <p>{error}</p>}
          {openError && <p>{openError}</p>}
          {socketError && <p>{socketError}</p>}
          {isSearching && friendsError && <p>{friendsError}</p>}
        </div>
      )}

      {/* Conversations list */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <p className="px-4 pb-2 pt-4 text-xs font-semibold uppercase tracking-wider text-[#718096]">
          {isSearching ? 'Search Results' : 'Conversations'}
        </p>

        {listLoading && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#ABB7C9]">
            <LoaderCircle size={18} className="animate-spin" />
            Loading...
          </div>
        )}

        {!listLoading &&
          !error &&
          !(isSearching && friendsError) &&
          visibleItems.length === 0 && (
            <div className="px-5 py-12 text-center">
              <UsersRound size={32} className="mx-auto mb-3 text-[#718096]" />

              <p className="text-sm font-medium">
                {isSearching
                  ? 'No friends found'
                  : filter === 'unread'
                    ? 'No unread messages'
                    : 'No conversations yet'}
              </p>

              {!isSearching && filter === 'all' && (
                <>
                  <p className="mt-2 text-xs text-[#ABB7C9]">
                    Search for a friend to start chatting.
                  </p>

                  <Link
                    to="/friends"
                    className="mt-4 inline-block text-sm font-medium text-[#C4AEFF] hover:underline"
                  >
                    Find Friends
                  </Link>
                </>
              )}
            </div>
          )}

        {!listLoading &&
          visibleItems.map((item) => {
            const isOnline =
              !item.isFriend || onlineUserIds === null
                ? null
                : onlineUserIds.has(item.userId);
            const isActive =
              !!item.conversationId && selectedId === item.conversationId;

            const unread = item.unread ?? 0;

            return (
              <button
                key={item.userId}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => void handleOpenChat(item)}
                disabled={openingId !== null}
                className={`flex w-full items-center gap-3 border-b border-[#26303D] px-4 py-4 text-left transition disabled:opacity-60 ${
                  isActive ? 'bg-[#2B2358]' : 'hover:bg-[#1E2734]'
                }`}
              >
                {/* Avatar with Online / Offline status */}
                {/* Avatar with Online / Offline status */}
                <div className="relative h-12 w-12 shrink-0">
                  <img
                    src={
                      item.avatarUrl
                        ? `${API_BASE_URL}/uploads/avatars/${item.avatarUrl}`
                        : defaultAvatar
                    }
                    alt={item.name}
                    className="
      h-full w-full rounded-full
      border border-[#354151]
      object-cover
    "
                    onError={(event) => {
                      if (
                        event.currentTarget.getAttribute('src') !==
                        defaultAvatar
                      ) {
                        event.currentTarget.src = defaultAvatar;
                      }
                    }}
                  />

                  {isOnline !== null && (
                    <span
                      role="img"
                      aria-label={isOnline ? 'Online' : 'Offline'}
                      title={isOnline ? 'Online' : 'Offline'}
                      className={`
        absolute bottom-0 right-0
        h-3.5 w-3.5 rounded-full
        border-2 border-[#151C26]
        ${isOnline ? 'bg-green-500' : 'bg-slate-500'}
      `}
                    />
                  )}
                </div>

                {/* Friend information */}
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm font-semibold">
                      {item.name}
                    </p>

                    {!item.isFriend && item.conversationId && (
                      <Lock
                        size={13}
                        className="shrink-0 text-[#718096]"
                        aria-label="Messaging unavailable"
                      />
                    )}
                  </div>

                  <p
                    className={`mt-1 truncate text-xs ${
                      unread > 0
                        ? 'font-medium text-[#E0DBF6]'
                        : 'text-[#ABB7C9]'
                    }`}
                  >
                    {item.lastMessage ? (
                      <>
                        {item.lastMessage.senderId === user?.id && (
                          <span className="text-[#718096]">You: </span>
                        )}

                        {item.lastMessage.content}
                      </>
                    ) : item.conversationId ? (
                      'No messages yet'
                    ) : (
                      'Start a conversation'
                    )}
                  </p>
                </div>

                {/* Time and unread badge */}
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {item.lastMessage && (
                    <span
                      className={`text-[11px] ${
                        unread > 0 ? 'text-[#C4AEFF]' : 'text-[#718096]'
                      }`}
                    >
                      {formatConversationTime(item.lastMessage.createdAt)}
                    </span>
                  )}

                  {openingId === item.userId ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin text-[#C4AEFF]"
                    />
                  ) : unread > 0 ? (
                    <span className="min-w-5 rounded-full bg-[#A88AFF] px-1.5 py-0.5 text-center text-[11px] font-bold text-[#0D1117]">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  ) : !item.conversationId ? (
                    <MessageCircle size={17} className="text-[#A88AFF]" />
                  ) : null}
                </div>
              </button>
            );
          })}
      </div>
    </aside>
  );
}
