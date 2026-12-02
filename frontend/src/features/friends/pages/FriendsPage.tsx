import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Trash2,
  Inbox,
  LoaderCircle,
} from 'lucide-react';

import { createConversation } from '../../chat/services/chatService';

// Types dyal Backend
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
}

function FriendAvatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl: string | null;
}) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#493777] bg-[#382765] text-sm font-semibold text-[#C4AEFF]">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className="h-full w-full object-cover"
        />
      ) : (
        name.charAt(0).toUpperCase() || '?'
      )}
    </div>
  );
}

export default function FriendsPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Search Users
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Send Friend Request
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [sentLoading, setSentLoading] = useState(true);
  const [sentError, setSentError] = useState('');

  // Friends
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendsError, setFriendsError] = useState('');

  // Received Friend Requests
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');

  const [processingRequestId, setProcessingRequestId] = useState<string | null>(
    null,
  );

  // Remove Friend
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null);

  // Chat
  const [openingChatId, setOpeningChatId] = useState<string | null>(null);

  // 1. Search Users
  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isAuthenticated) {
      setError('Please log in');
      return;
    }

    const text = query.trim();

    if (text.length < 2 || text.length > 50) {
      setError('Search must contain 2 to 50 characters');
      return;
    }

    setLoading(true);
    setError('');
    setUsers([]);
    setHasSearched(false);

    try {
      const data: User[] = await searchUsers(text);

      setUsers(data);
      setHasSearched(true);
    } catch {
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  }

  // 2. Send Friend Request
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

  // 3. Load Friends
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
  }, [isAuthenticated]);

  // 4. Load Received Friend Requests
  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    setRequestsLoading(true);
    setRequestsError('');

    getReceivedRequests()
      .then((data: FriendRequest[]) => {
        if (active) {
          setRequests(data);
        }
      })
      .catch(() => {
        if (active) {
          setRequestsError('Failed to load requests');
        }
      })
      .finally(() => {
        if (active) {
          setRequestsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // 5. Load Sent Friend Requests
  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    setSentLoading(true);
    setSentError('');

    getSentRequests()
      .then((data: SentFriendRequest[]) => {
        if (active) {
          setSentIds(data.map((request) => request.receiverId));
        }
      })
      .catch(() => {
        if (active) {
          setSentError('Failed to load sent requests');
        }
      })
      .finally(() => {
        if (active) {
          setSentLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // 6. Accept / Reject Friend Request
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
      }
    } catch {
      setRequestsError('Failed to process friend request');
    } finally {
      setProcessingRequestId(null);
    }
  }

  // 7. Remove Friend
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
    } catch {
      setFriendsError('Failed to remove friend');
    } finally {
      setRemovingFriendId(null);
    }
  }

  // 8. Open Conversation
  async function handleOpenChat(friendUserId: string) {
    if (!isAuthenticated || openingChatId !== null) {
      return;
    }

    setOpeningChatId(friendUserId);
    setFriendsError('');

    try {
      const conversation = await createConversation(friendUserId);

      navigate(`/messages/${conversation.id}`);
    } catch {
      setFriendsError('Failed to open conversation');
    } finally {
      setOpeningChatId(null);
    }
  }

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    const refreshSentRequests = async () => {
      try {
        const data: { receiverId: string }[] = await getSentRequests();

        if (!active) return;

        setSentIds(data.map((request) => request.receiverId));
        setSentError('');
      } catch {
        if (active) {
          setSentError('Failed to refresh sent requests');
        }
      }
    };

    window.addEventListener('focus', refreshSentRequests);

    return () => {
      active = false;
      window.removeEventListener('focus', refreshSentRequests);
    };
  }, [isAuthenticated]);

  // 9. Check if data dyal relationships salat loading
  const relationshipsUnavailable =
    sentLoading ||
    friendsLoading ||
    requestsLoading ||
    !!sentError ||
    !!friendsError ||
    !!requestsError;

  
return (
  <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-[#F2F3F7]">
    {/* Page Header */}
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#493777] bg-[#382765]">
          <UsersRound size={23} className="text-[#C4AEFF]" />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Friends & Connections
          </h1>
          <p className="mt-1 text-sm text-[#ABB7C9]">
            Connect, communicate and collaborate with others.
          </p>
        </div>
      </div>

      <div className="rounded-full border border-[#382765] bg-[#201B33] px-4 py-2 text-sm text-[#C4AEFF]">
        {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
      </div>
    </header>

    {/* Search Users */}
    <section className="rounded-2xl border border-[#26303D] bg-[#151C26] p-5 shadow-lg shadow-black/10 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2B2358] text-[#C4AEFF]">
          <Search size={20} />
        </div>

        <div>
          <h2 className="text-lg font-semibold">Find People</h2>
          <p className="text-sm text-[#ABB7C9]">
            Search for users and send friend requests.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSearch}
        role="search"
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#26303D] bg-[#0D1117] px-4 transition-colors focus-within:border-[#A88AFF]">
          <Search
            size={18}
            className="shrink-0 text-[#ABB7C9]"
          />

          <input
            type="search"
            value={query}
            maxLength={50}
            aria-label="Search users"
            placeholder="Search users by name..."
            onChange={(event) => {
              setQuery(event.target.value);
              setUsers([]);
              setHasSearched(false);
            }}
            className="h-12 w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-[#718096]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#A88AFF] px-6 text-sm font-semibold text-[#0D1117] transition hover:bg-[#C4AEFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Search size={17} />
          )}
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {sentError && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {sentError}
        </p>
      )}

      {hasSearched && users.length === 0 && (
        <div className="mt-5 rounded-xl border border-dashed border-[#334155] p-8 text-center text-[#ABB7C9]">
          <Search size={27} className="mx-auto mb-3 opacity-60" />
          <p className="text-sm">No users found</p>
        </div>
      )}

      {users.length > 0 && (
        <div className="mt-5 space-y-2">
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[#ABB7C9]">
            Search Results
          </p>

          {users.map((user) => {
            const alreadyFriend = friends.some(
              (friend) => friend.user.id === user.id,
            );

            const requestSent = sentIds.includes(user.id);

            const requestReceived = requests.some(
              (request) => request.sender.id === user.id,
            );

            return (
              <div
                key={user.id}
                className="flex flex-col gap-3 rounded-xl border border-[#26303D] bg-[#101721] p-4 transition hover:border-[#493777] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FriendAvatar
                    name={user.name}
                    avatarUrl={user.avatarUrl}
                  />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {user.name}
                    </p>
                    <p className="text-xs text-[#ABB7C9]">
                      DocFlow User
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddFriend(user.id)}
                  disabled={
                    !isAuthenticated ||
                    relationshipsUnavailable ||
                    sendingTo !== null ||
                    alreadyFriend ||
                    requestSent ||
                    requestReceived
                  }
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#2B2358] px-4 text-sm font-medium text-[#C4AEFF] transition hover:bg-[#382765] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UserPlus size={16} />
                  {alreadyFriend
                    ? 'Already Friends'
                    : requestReceived
                      ? 'Request Received'
                      : requestSent
                        ? 'Request Sent'
                        : sendingTo === user.id
                          ? 'Sending...'
                          : relationshipsUnavailable
                            ? 'Unavailable'
                            : 'Add Friend'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>

    {/* Friends and Requests */}
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      {/* My Friends */}
      <section className="overflow-hidden rounded-2xl border border-[#26303D] bg-[#151C26]">
        <div className="flex items-center justify-between border-b border-[#26303D] p-5">
          <div className="flex items-center gap-3">
            <UsersRound size={20} className="text-[#A88AFF]" />

            <h2 className="text-lg font-semibold">My Friends</h2>
          </div>

          <span className="rounded-full bg-[#2B2358] px-3 py-1 text-xs font-semibold text-[#C4AEFF]">
            {friends.length}
          </span>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {friendsLoading && (
            <p className="text-sm text-[#ABB7C9]">
              Loading friends...
            </p>
          )}

          {friendsError && (
            <p role="alert" className="text-sm text-red-400">
              {friendsError}
            </p>
          )}

          {!friendsLoading &&
            !friendsError &&
            friends.length === 0 && (
              <div className="py-10 text-center">
                <UsersRound
                  size={32}
                  className="mx-auto mb-3 text-[#718096]"
                />
                <p className="font-medium">No friends yet</p>
                <p className="mt-1 text-sm text-[#ABB7C9]">
                  Search for users to start connecting.
                </p>
              </div>
            )}

          {friends.map((friend) => (
            <div
              key={friend.friendshipId}
              className="rounded-xl border border-[#26303D] bg-[#101721] p-4 transition hover:border-[#493777]"
            >
              <div className="mb-4 flex min-w-0 items-center gap-3">
                <FriendAvatar
                  name={friend.user.name}
                  avatarUrl={friend.user.avatarUrl}
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {friend.user.name}
                  </p>
                  <p className="text-xs text-[#ABB7C9]">
                    Friend
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={openingChatId !== null}
                  onClick={() => handleOpenChat(friend.user.id)}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#2B2358] px-3 text-sm font-medium text-[#C4AEFF] transition hover:bg-[#382765] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MessageCircle size={16} />
                  {openingChatId === friend.user.id
                    ? 'Opening...'
                    : 'Message'}
                </button>

                <button
                  type="button"
                  disabled={removingFriendId !== null}
                  onClick={() => handleRemoveFriend(friend.user.id)}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3 text-sm font-medium text-red-300 transition hover:bg-red-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  {removingFriendId === friend.user.id
                    ? 'Removing...'
                    : 'Remove'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Friend Requests */}
      <section className="overflow-hidden rounded-2xl border border-[#26303D] bg-[#151C26]">
        <div className="flex items-center justify-between border-b border-[#26303D] p-5">
          <div className="flex items-center gap-3">
            <Inbox size={20} className="text-[#A88AFF]" />
            <h2 className="text-lg font-semibold">
              Friend Requests
            </h2>
          </div>

          <span className="rounded-full bg-[#2B2358] px-3 py-1 text-xs font-semibold text-[#C4AEFF]">
            {requests.length}
          </span>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {requestsLoading && (
            <p className="text-sm text-[#ABB7C9]">
              Loading requests...
            </p>
          )}

          {requestsError && (
            <p role="alert" className="text-sm text-red-400">
              {requestsError}
            </p>
          )}

          {!requestsLoading &&
            !requestsError &&
            requests.length === 0 && (
              <div className="py-10 text-center">
                <Inbox
                  size={32}
                  className="mx-auto mb-3 text-[#718096]"
                />
                <p className="font-medium">All caught up!</p>
                <p className="mt-1 text-sm text-[#ABB7C9]">
                  No pending friend requests.
                </p>
              </div>
            )}

          {requests.map((request) => (
            <div
              key={request.id}
              className="rounded-xl border border-[#26303D] bg-[#101721] p-4"
            >
              <div className="mb-4 flex min-w-0 items-center gap-3">
                <FriendAvatar
                  name={request.sender.name}
                  avatarUrl={request.sender.avatarUrl}
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {request.sender.name}
                  </p>
                  <p className="text-xs text-[#ABB7C9]">
                    Wants to connect with you
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={processingRequestId !== null}
                  onClick={() =>
                    handleRequestAction(request.id, 'accept')
                  }
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#A88AFF] px-3 text-sm font-semibold text-[#0D1117] transition hover:bg-[#C4AEFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check size={16} />
                  {processingRequestId === request.id
                    ? 'Processing...'
                    : 'Accept'}
                </button>

                <button
                  type="button"
                  disabled={processingRequestId !== null}
                  onClick={() =>
                    handleRequestAction(request.id, 'reject')
                  }
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[#334155] bg-[#242C39] px-3 text-sm font-medium text-[#C8D1E1] transition hover:bg-[#334155] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={16} />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  </div>
);
}
