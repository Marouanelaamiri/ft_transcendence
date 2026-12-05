import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

import { useNavigate, useSearchParams } from 'react-router-dom';

import defaultAvatar from '../../../assets/default-avatar.png';

import { useAuth } from '../../../context/AuthContext';

import {
  getFriends,
  searchUsers,
  sendFriendRequest,
  getReceivedRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  removeFriend,
  getSentRequests,
} from '../services/friendsService';

import {
  Search,
  UsersRound,
  UserPlus,
  MessageCircle,
  Check,
  X,
  Inbox,
  LoaderCircle,
} from 'lucide-react';

import { createConversation } from '../../chat/services/chatService';

import { useChatInbox } from '../../chat/context/ChatInboxContext';

import { API_BASE_URL } from '../../workspace/config/api';
import Button from '../../../components/ui/Button';

// Types

interface User {
  id: string;
  name: string;
  avatarUrl: string | null;
}

interface Friend {
  friendshipId: string;
  user: User;
}

interface FriendRequest {
  id: string;
  status: string;
  sender: User;
}

interface SentFriendRequest {
  receiverId: string;
  receiver: User;
}

type FriendsTab = 'friends' | 'requests' | 'sent' | 'search';

// Workspace design styles

const primaryButton = `
  inline-flex min-h-10 items-center justify-center
  gap-2 rounded-[7px]
  border border-[#7649FF]
  bg-gradient-to-br from-[#8050FF] to-[#5932FF]
  px-4 py-2 text-[13px] font-semibold text-white
  transition hover:brightness-110
  focus-visible:outline focus-visible:outline-2
  focus-visible:outline-[#A88AFF]
  disabled:cursor-not-allowed disabled:opacity-50
`;

const secondaryButton = `
  inline-flex min-h-10 items-center justify-center
  gap-2 rounded-[7px]
  border border-[#465169] bg-[#111820]
  px-3 py-2 text-xs font-medium text-[#F2F3F7]
  transition hover:bg-[#202936]
  focus-visible:outline focus-visible:outline-2
  focus-visible:outline-[#A88AFF]
  disabled:cursor-not-allowed disabled:opacity-50
`;

const dangerButton = `
  inline-flex min-h-10 items-center justify-center
  gap-2 rounded-[7px]
  border border-[#465169] bg-[#111820]
  px-3 py-2 text-xs font-medium text-[#FF6975]
  transition hover:border-[#FF6975]
  hover:bg-[#321D28]
  focus-visible:outline focus-visible:outline-2
  focus-visible:outline-[#FF6975]
  disabled:cursor-not-allowed disabled:opacity-50
`;

const searchStyle = `
  flex min-h-[46px] min-w-0 flex-1
  items-center gap-3 rounded-lg
  border border-[#354151]
  bg-[#192029] px-4
  focus-within:border-[#8050FF]
`;

const inputStyle = `
  w-full min-w-0 bg-transparent
  py-3 text-[13px] text-[#F2F3F7]
  outline-none placeholder:text-[#8B95A7]
`;

// Avatar URL compatible with Workspace

function getAvatarSrc(avatarUrl: string) {
  if (avatarUrl.startsWith('/') || /^https?:\/\//i.test(avatarUrl)) {
    return avatarUrl;
  }

  return `${API_BASE_URL}/uploads/avatars/${encodeURIComponent(avatarUrl)}`;
}

// Avatar

function FriendAvatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl: string | null;
}) {
  return (
    <img
      src={
        avatarUrl
          ? `${API_BASE_URL}/uploads/avatars/${avatarUrl}`
          : defaultAvatar
      }
      alt={name}
      className="
        size-10 shrink-0 rounded-full
        border border-[#354151]
        object-cover
      "
      onError={(event) => {
        if (event.currentTarget.getAttribute('src') !== defaultAvatar) {
          event.currentTarget.src = defaultAvatar;
        }
      }}
    />
  );
}

// User information inside table

function UserCell({ user, description }: { user: User; description?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <FriendAvatar name={user.name} avatarUrl={user.avatarUrl} />

      <div className="min-w-0">
        <p className="break-words font-medium text-[#F2F3F7]">{user.name}</p>

        {description && (
          <p className="mt-1 break-words text-xs text-[#ABB7C9]">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

// Reusable table

function FriendsTable({
  children,
  statusLabel = 'Status',
}: {
  children: ReactNode;
  statusLabel?: string;
}) {
  return (
    <div
      className="
        overflow-x-auto rounded-xl
        border border-[#354151]
      "
    >
      <table
        className="
          w-full min-w-[530px]
          table-fixed border-collapse
          text-left text-[13px]
        "
      >
        <thead
          className="
            bg-[#121A23]
            [&_th]:border-b
            [&_th]:border-[#354151]
            [&_th]:px-4
            [&_th]:py-[13px]
            [&_th]:font-medium
            [&_th]:text-[#F2F3F7]
          "
        >
          <tr>
            <th className="w-[42%]">User</th>

            <th className="w-[23%]">{statusLabel}</th>

            <th className="w-[35%] text-right">Actions</th>
          </tr>
        </thead>

        <tbody
          className="
            [&_tr]:h-[76px]
            [&_td]:border-b
            [&_td]:border-[#26303D]
            [&_td]:px-4
            [&_td]:py-3
            [&_td]:align-middle
            [&_tr:last-child_td]:border-b-0
            [&_tr]:transition-colors
            [&_tr]:hover:bg-[#121A23]
          "
        >
          {children}
        </tbody>
      </table>
    </div>
  );
}

// Empty state

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div
      className="
        flex flex-col items-center
        justify-center gap-3
        rounded-xl border border-[#354151]
        px-5 py-12 text-center
      "
    >
      <Inbox size={30} className="text-[#8B95A7]" />

      <h3 className="font-medium text-[#F2F3F7]">{title}</h3>

      <p className="text-[13px] text-[#ABB7C9]">{description}</p>
    </div>
  );
}

// Loading state

function LoadingState() {
  return (
    <div
      role="status"
      className="
        flex items-center justify-center
        gap-2 py-12 text-sm text-[#ABB7C9]
      "
    >
      <LoaderCircle size={18} className="animate-spin text-[#A88AFF]" />
      Loading...
    </div>
  );
}

export default function FriendsPage() {
  const { isAuthenticated } = useAuth();

  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');

  const activeTab: FriendsTab =
    tabParam === 'requests' || tabParam === 'sent' || tabParam === 'search'
      ? tabParam
      : 'friends';

  const { onlineUserIds, friendshipRevision, refreshInbox } = useChatInbox();

  // Local table search

  const [listQuery, setListQuery] = useState('');

  // Search users

  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [hasSearched, setHasSearched] = useState(false);

  // Remember users returned by search

  const [knownUsers, setKnownUsers] = useState<Record<string, User>>({});

  // Sent requests

  const [sendingTo, setSendingTo] = useState<string | null>(null);

  const [sentIds, setSentIds] = useState<string[]>([]);

  const [sentLoading, setSentLoading] = useState(true);

  const [sentError, setSentError] = useState('');

  // Friends

  const [friends, setFriends] = useState<Friend[]>([]);

  const [friendsLoading, setFriendsLoading] = useState(true);

  const [friendsError, setFriendsError] = useState('');

  // Received requests

  const [requests, setRequests] = useState<FriendRequest[]>([]);

  const [requestsLoading, setRequestsLoading] = useState(true);

  const [requestsError, setRequestsError] = useState('');

  const [processingRequestId, setProcessingRequestId] = useState<string | null>(
    null,
  );

  // Remove friend

  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null);

  // Chat

  const [openingChatId, setOpeningChatId] = useState<string | null>(null);

  // Change active tab

  function changeTab(tab: FriendsTab) {
    setListQuery('');

    const params = new URLSearchParams(searchParams);

    if (tab === 'friends') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }

    setSearchParams(params);
  }

  // 1. Search users

  // Live search with debounce
  useEffect(() => {
    if (!isAuthenticated || activeTab !== 'search') {
      return;
    }

    const text = query.trim();

    setError('');
    setUsers([]);
    setHasSearched(false);

    // Minimum 2 characters
    if (text.length < 2 || text.length > 50) {
      setLoading(false);
      return;
    }

    setLoading(true);

    let active = true;

    const timer = window.setTimeout(async () => {
      try {
        const data: User[] = await searchUsers(text);

        if (!active) return;

        setUsers(data);
        setHasSearched(true);

        setKnownUsers((current) => ({
          ...current,
          ...Object.fromEntries(data.map((user) => [user.id, user])),
        }));
      } catch {
        if (active) {
          setError('Search failed');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 300);

    // Cleanup
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, isAuthenticated, activeTab]);

  // 2. Send friend request

  async function handleAddFriend(receiverId: string) {
    const alreadyFriend = friends.some(
      (friend) => friend.user.id === receiverId,
    );

    const requestReceived = requests.some(
      (request) => request.sender.id === receiverId,
    );

    if (
      !isAuthenticated ||
      sendingTo !== null ||
      sentLoading ||
      !!sentError ||
      friendsLoading ||
      !!friendsError ||
      requestsLoading ||
      !!requestsError ||
      alreadyFriend ||
      requestReceived ||
      sentIds.includes(receiverId)
    ) {
      return;
    }

    setSendingTo(receiverId);
    setError('');

    try {
      await sendFriendRequest(receiverId);

      setSentIds((current) =>
        current.includes(receiverId) ? current : [...current, receiverId],
      );
    } catch {
      setError('Failed to send friend request');
    } finally {
      setSendingTo(null);
    }
  }

  // 3. Load friends

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    setFriendsLoading(true);
    setFriendsError('');

    getFriends()
      .then((data: Friend[]) => {
        if (active) {
          setFriends(data);
        }
      })
      .catch(() => {
        if (active) {
          setFriendsError('Failed to load friends');
        }
      })
      .finally(() => {
        if (active) {
          setFriendsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, friendshipRevision]);

  // 4. Load received requests

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;
    let version = 0;

    async function loadRequests() {
      const currentVersion = ++version;

      setRequestsLoading(true);

      try {
        const data: FriendRequest[] = await getReceivedRequests();

        if (!active || currentVersion !== version) {
          return;
        }

        setRequests(data);
        setRequestsError('');
      } catch {
        if (active && currentVersion === version) {
          setRequestsError('Failed to load requests');
        }
      } finally {
        if (active && currentVersion === version) {
          setRequestsLoading(false);
        }
      }
    }

    void loadRequests();

    window.addEventListener('focus', loadRequests);

    return () => {
      active = false;

      window.removeEventListener('focus', loadRequests);
    };
  }, [isAuthenticated, friendshipRevision]);

  // 5. Load sent requests

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;
    let version = 0;

    async function loadSentRequests() {
      const currentVersion = ++version;

      setSentLoading(true);

      try {
        const data: SentFriendRequest[] = await getSentRequests();

        if (!active || currentVersion !== version) {
          return;
        }

        // Store receiver IDs
        setSentIds(data.map((request) => request.receiverId));

        // Store receiver information
        setKnownUsers((current) => ({
          ...current,
          ...Object.fromEntries(
            data.map((request) => [request.receiverId, request.receiver]),
          ),
        }));

        setSentError('');
      } catch {
        if (active && currentVersion === version) {
          setSentError('Failed to load sent requests');
        }
      } finally {
        if (active && currentVersion === version) {
          setSentLoading(false);
        }
      }
    }

    void loadSentRequests();

    window.addEventListener('focus', loadSentRequests);

    return () => {
      active = false;

      window.removeEventListener('focus', loadSentRequests);
    };
  }, [isAuthenticated, friendshipRevision]);

  // 6. Accept / Reject friend request

  async function handleRequestAction(
    requestId: string,
    action: 'accept' | 'reject',
  ) {
    if (!isAuthenticated || processingRequestId !== null) {
      return;
    }

    setProcessingRequestId(requestId);
    setRequestsError('');

    try {
      if (action === 'accept') {
        await acceptFriendRequest(requestId);
      } else {
        await rejectFriendRequest(requestId);
      }

      setRequests((current) =>
        current.filter((request) => request.id !== requestId),
      );

      if (action === 'accept') {
        try {
          const updatedFriends: Friend[] = await getFriends();

          setFriends(updatedFriends);
          setFriendsError('');
        } catch {
          setFriendsError('Failed to refresh friends');
        }

        void refreshInbox();
      }
    } catch {
      setRequestsError('Failed to process friend request');
    } finally {
      setProcessingRequestId(null);
    }
  }

  // 7. Remove friend

  async function handleRemoveFriend(friendUserId: string) {
    if (!isAuthenticated || removingFriendId !== null) {
      return;
    }

    setRemovingFriendId(friendUserId);
    setFriendsError('');

    try {
      await removeFriend(friendUserId);

      setFriends((current) =>
        current.filter((friend) => friend.user.id !== friendUserId),
      );

      void refreshInbox();
    } catch {
      setFriendsError('Failed to remove friend');
    } finally {
      setRemovingFriendId(null);
    }
  }

  // 8. Open conversation

  async function handleOpenChat(friendUserId: string) {
    if (!isAuthenticated || openingChatId !== null) {
      return;
    }

    setOpeningChatId(friendUserId);
    setFriendsError('');

    try {
      const conversation = await createConversation(friendUserId);

      void refreshInbox();

      navigate(`/messages/${conversation.id}`);
    } catch {
      setFriendsError('Failed to open conversation');
    } finally {
      setOpeningChatId(null);
    }
  }

  // Relationship data validation

  const relationshipsUnavailable =
    sentLoading ||
    friendsLoading ||
    requestsLoading ||
    !!sentError ||
    !!friendsError ||
    !!requestsError;

  // Local filtering

  const searchText = listQuery.trim().toLowerCase();

  const filteredFriends = friends.filter((friend) =>
    friend.user.name.toLowerCase().includes(searchText),
  );

  const filteredRequests = requests.filter((request) =>
    request.sender.name.toLowerCase().includes(searchText),
  );

  const filteredSentIds = sentIds.filter((id) =>
    (knownUsers[id]?.name ?? id).toLowerCase().includes(searchText),
  );

  const tabs: {
    id: FriendsTab;
    label: string;
    count?: number;
  }[] = [
    {
      id: 'friends',
      label: 'My Friends',
      count: friends.length,
    },
    {
      id: 'requests',
      label: 'Requests',
      count: requests.length,
    },
    {
      id: 'sent',
      label: 'Sent Requests',
      count: sentIds.length,
    },
    {
      id: 'search',
      label: 'Find People',
    },
  ];

  return (
    <div className="w-full min-w-0 text-[#F2F3F7]">
      {/* Page Header */}

      <header className="mb-6">
        <h1 className="text-2xl font-bold">Friends</h1>

        <p className="mt-2 text-sm text-[#ABB7C9]">
          Manage your connections and communicate with your friends.
        </p>
      </header>

      {/* Navigation tabs */}

      <nav
        aria-label="Friends sections"
        className="
          mb-6 flex items-center gap-6
          overflow-x-auto
          border-b border-[#26303D]
        "
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={activeTab === tab.id ? 'page' : undefined}
            onClick={() => changeTab(tab.id)}
            className={`
              flex shrink-0 items-center gap-2
              whitespace-nowrap border-b-2
              px-1 pb-3 pt-2
              text-[13px] font-medium
              transition-colors

              ${
                activeTab === tab.id
                  ? 'border-[#8050FF] text-[#C6B2FF]'
                  : 'border-transparent text-[#ABB7C9] hover:text-[#F2F3F7]'
              }
            `}
          >
            {tab.label}

            {tab.count !== undefined && (
              <span
                className={`
                  rounded-full px-2 py-0.5
                  text-[11px]

                  ${
                    activeTab === tab.id
                      ? 'bg-[#30265C] text-[#D9C9FF]'
                      : 'bg-[#202936] text-[#ABB7C9]'
                  }
                `}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* MY FRIENDS */}

      {activeTab === 'friends' && (
        <section className="w-full">
          <div
            className="
              mb-5 flex flex-wrap
              items-center justify-between gap-3
            "
          >
            <div>
              <h2 className="text-xl font-semibold">My Friends</h2>

              <p className="mt-2 text-[13px] text-[#ABB7C9]">
                People you are connected with.
              </p>
            </div>

            <Button variant="docflow" onClick={() => changeTab('search')}>
              <UserPlus size={18} />
              Find People
            </Button>
          </div>

          <label className={`${searchStyle} mb-5`}>
            <Search size={18} className="shrink-0 text-[#ABB7C9]" />

            <input
              type="search"
              aria-label="Search friends"
              placeholder="Search friends..."
              value={listQuery}
              onChange={(event) => setListQuery(event.target.value)}
              className={inputStyle}
            />
          </label>

          {friendsError && (
            <p role="alert" className="mb-4 text-sm text-[#FF6975]">
              {friendsError}
            </p>
          )}

          {friendsLoading ? (
            <LoadingState />
          ) : filteredFriends.length === 0 ? (
            <EmptyState
              title={listQuery ? 'No matching friends' : 'No friends yet'}
              description={
                listQuery
                  ? 'Try a different search.'
                  : 'Find people and start connecting.'
              }
            />
          ) : (
            <FriendsTable>
              {filteredFriends.map((friend) => {
                const online =
                  onlineUserIds === null
                    ? null
                    : onlineUserIds.has(friend.user.id);

                return (
                  <tr key={friend.friendshipId}>
                    <td>
                      <UserCell user={friend.user} />
                    </td>

                    {/* Presence status */}

                    <td>
                      <span
                        className="
                          inline-flex items-center
                          gap-2 whitespace-nowrap
                          text-xs
                        "
                      >
                        <span
                          className={`
                            size-2 rounded-full
                            ${online ? 'bg-[#8CDDB5]' : 'bg-[#8B95A7]'}
                          `}
                        />

                        <span
                          className={
                            online ? 'text-[#8CDDB5]' : 'text-[#ABB7C9]'
                          }
                        >
                          {online === null
                            ? 'Unknown'
                            : online
                              ? 'Online'
                              : 'Offline'}
                        </span>
                      </span>
                    </td>

                    {/* Actions */}

                    <td>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={openingChatId !== null}
                          onClick={() => void handleOpenChat(friend.user.id)}
                          className={secondaryButton}
                        >
                          {openingChatId === friend.user.id ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : (
                            <MessageCircle size={15} />
                          )}
                          Message
                        </button>

                        <button
                          type="button"
                          disabled={removingFriendId !== null}
                          onClick={() =>
                            void handleRemoveFriend(friend.user.id)
                          }
                          className={dangerButton}
                        >
                          {removingFriendId === friend.user.id
                            ? 'Removing...'
                            : 'Remove'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </FriendsTable>
          )}

          <p className="mt-4 text-[13px] text-[#ABB7C9]">
            {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
          </p>
        </section>
      )}

      {/* RECEIVED REQUESTS */}

      {activeTab === 'requests' && (
        <section className="w-full">
          <h2 className="text-xl font-semibold">Friend Requests</h2>

          <p className="mb-5 mt-2 text-[13px] text-[#ABB7C9]">
            Manage incoming friend requests.
          </p>

          <label className={`${searchStyle} mb-5`}>
            <Search size={18} className="shrink-0 text-[#ABB7C9]" />

            <input
              type="search"
              aria-label="Search requests"
              placeholder="Search requests..."
              value={listQuery}
              onChange={(event) => setListQuery(event.target.value)}
              className={inputStyle}
            />
          </label>

          {requestsError && (
            <p role="alert" className="mb-4 text-sm text-[#FF6975]">
              {requestsError}
            </p>
          )}

          {requestsLoading ? (
            <LoadingState />
          ) : filteredRequests.length === 0 ? (
            <EmptyState
              title="No friend requests"
              description={
                listQuery
                  ? 'No matching requests found.'
                  : "You're all caught up!"
              }
            />
          ) : (
            <FriendsTable>
              {filteredRequests.map((request) => (
                <tr key={request.id}>
                  <td>
                    <UserCell
                      user={request.sender}
                      description="Wants to connect with you"
                    />
                  </td>

                  <td>
                    <span
                      className="
                        inline-flex rounded-md
                        bg-[#3B2F1B]
                        px-2 py-1
                        text-[11px] font-semibold
                        text-[#FFD589]
                      "
                    >
                      Pending
                    </span>
                  </td>

                  <td>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={processingRequestId !== null}
                        onClick={() =>
                          void handleRequestAction(request.id, 'accept')
                        }
                        className={primaryButton}
                      >
                        {processingRequestId === request.id ? (
                          <LoaderCircle size={15} className="animate-spin" />
                        ) : (
                          <Check size={15} />
                        )}
                        Accept
                      </button>

                      <button
                        type="button"
                        disabled={processingRequestId !== null}
                        onClick={() =>
                          void handleRequestAction(request.id, 'reject')
                        }
                        className={dangerButton}
                      >
                        <X size={15} />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </FriendsTable>
          )}
        </section>
      )}

      {/* SENT REQUESTS */}

      {activeTab === 'sent' && (
        <section className="w-full">
          <h2 className="text-xl font-semibold">Sent Requests</h2>

          <p className="mb-5 mt-2 text-[13px] text-[#ABB7C9]">
            Friend requests waiting for a response.
          </p>

          <label className={`${searchStyle} mb-5`}>
            <Search size={18} className="shrink-0 text-[#ABB7C9]" />

            <input
              type="search"
              aria-label="Search sent requests"
              placeholder="Search sent requests..."
              value={listQuery}
              onChange={(event) => setListQuery(event.target.value)}
              className={inputStyle}
            />
          </label>

          {sentError && (
            <p role="alert" className="mb-4 text-sm text-[#FF6975]">
              {sentError}
            </p>
          )}

          {sentLoading ? (
            <LoadingState />
          ) : filteredSentIds.length === 0 ? (
            <EmptyState
              title="No sent requests"
              description="Your pending outgoing requests will appear here."
            />
          ) : (
            <FriendsTable>
              {filteredSentIds.map((receiverId) => {
                const receiver = knownUsers[receiverId];

                return (
                  <tr key={receiverId}>
                    <td>
                      <UserCell
                        user={
                          receiver ?? {
                            id: receiverId,
                            name: 'Unknown user',
                            avatarUrl: null,
                          }
                        }
                      />
                    </td>

                    <td>
                      <span
                        className="
                          rounded-md bg-[#3B2F1B]
                          px-2 py-1 text-[11px]
                          font-semibold text-[#FFD589]
                        "
                      >
                        Pending
                      </span>
                    </td>

                    <td className="text-right">
                      <span className="text-xs text-[#ABB7C9]">
                        Request sent
                      </span>
                    </td>
                  </tr>
                );
              })}
            </FriendsTable>
          )}
        </section>
      )}

      {/* FIND PEOPLE */}

      {/* FIND PEOPLE */}

      {activeTab === 'search' && (
        <section className="w-full">
          <h2 className="text-xl font-semibold">Find People</h2>

          <p className="mb-5 mt-2 text-[13px] text-[#ABB7C9]">
            Search for users and send friend requests.
          </p>

          {/* Live Search Bar */}

          <div role="search" className="mb-5">
            <div className={searchStyle}>
              <Search size={18} className="shrink-0 text-[#ABB7C9]" />

              <input
                type="search"
                value={query}
                maxLength={50}
                aria-label="Search users"
                placeholder="Search users by name..."
                onChange={(event) => setQuery(event.target.value)}
                className={inputStyle}
              />

              {loading && (
                <LoaderCircle
                  size={18}
                  className="shrink-0 animate-spin text-[#A88AFF]"
                />
              )}
            </div>
          </div>

          {/* Search Errors */}

          {error && (
            <p role="alert" className="mb-4 text-sm text-[#FF6975]">
              {error}
            </p>
          )}

          {/* Relationship Errors */}

          {(sentError || friendsError || requestsError) && (
            <p role="alert" className="mb-4 text-sm text-[#FF6975]">
              {sentError || friendsError || requestsError}
            </p>
          )}

          {/* Search Results */}

          {!loading && (
            <>
              {query.trim().length < 2 ? (
                <EmptyState
                  title="Discover people"
                  description="Enter at least 2 characters to search."
                />
              ) : users.length === 0 ? (
                hasSearched && (
                  <EmptyState
                    title="No users found"
                    description="Try searching for another name."
                  />
                )
              ) : (
                <FriendsTable>
                  {users.map((user) => {
                    const alreadyFriend = friends.some(
                      (friend) => friend.user.id === user.id,
                    );

                    const requestSent = sentIds.includes(user.id);

                    const requestReceived = requests.some(
                      (request) => request.sender.id === user.id,
                    );

                    return (
                      <tr key={user.id}>
                        {/* User */}

                        <td>
                          <UserCell user={user} description="DocFlow User" />
                        </td>

                        {/* Status */}

                        <td>
                          {relationshipsUnavailable ? (
                            <span className="text-xs text-[#ABB7C9]">
                              Unavailable
                            </span>
                          ) : alreadyFriend ? (
                            <span
                              className="
                                rounded-md
                                bg-[#19392E]
                                px-2 py-1
                                text-[11px]
                                font-medium
                                text-[#8CDDB5]
                              "
                            >
                              Friend
                            </span>
                          ) : requestSent || requestReceived ? (
                            <span
                              className="
                                rounded-md
                                bg-[#3B2F1B]
                                px-2 py-1
                                text-[11px]
                                font-medium
                                text-[#FFD589]
                              "
                            >
                              Pending
                            </span>
                          ) : (
                            <span className="text-xs text-[#ABB7C9]">
                              Not added
                            </span>
                          )}
                        </td>

                        {/* Actions */}

                        <td className="text-right">
                          <Button
                            variant="docflow"
                            type="button"
                            disabled={
                              !isAuthenticated ||
                              relationshipsUnavailable ||
                              sendingTo !== null ||
                              alreadyFriend ||
                              requestSent ||
                              requestReceived
                            }
                            onClick={() => void handleAddFriend(user.id)}
                          >
                            {sendingTo === user.id ? (
                              <LoaderCircle
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <UserPlus size={16} />
                            )}

                            {alreadyFriend
                              ? 'Already Friends'
                              : requestReceived
                                ? 'Request Received'
                                : requestSent
                                  ? 'Request Sent'
                                  : sendingTo === user.id
                                    ? 'Sending...'
                                    : 'Add Friend'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </FriendsTable>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
