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
} from '../services/friendsService';

import { createConversation } from '../../chat/services/chatService';

// Types dyal data li katrje3 mn Backend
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

export default function FriendsPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Search states
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Add Friend states
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<string[]>([]);

  // Friends states
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendsError, setFriendsError] = useState('');

  // Friend Requests states
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');

  const [processingRequestId, setProcessingRequestId] = useState<string | null>(
    null,
  );

  // Remove Friend state
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null);

  // Chat state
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
    if (
      !isAuthenticated ||
      sendingTo !== null ||
      sentIds.includes(receiverId)
    ) {
      return;
    }

    setSendingTo(receiverId);
    setError('');

    try {
      await sendFriendRequest(receiverId);

      setSentIds((current) => [...current, receiverId]);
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

  // 5. Accept / Reject Friend Request
  async function handleRequestAction(
    requestId: string,
    action: 'accept' | 'reject',
  ) {
    if (!isAuthenticated || processingRequestId !== null) return;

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

  // 6. Remove Friend
  async function handleRemoveFriend(friendUserId: string) {
    if (!isAuthenticated || removingFriendId !== null) return;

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

  // 7. Open Chat
  async function handleOpenChat(friendUserId: string) {
    if (!isAuthenticated || openingChatId !== null) return;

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

  return (
    <div>
      <h1>Friends</h1>

      {/* SECTION 1: Search Users */}
      <section>
        <h2>Search Users</h2>

        <form onSubmit={handleSearch}>
          <input
            value={query}
            placeholder="Search users..."
            onChange={(event) => {
              setQuery(event.target.value);
              setUsers([]);
              setHasSearched(false);
            }}
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {error && <p>{error}</p>}

        {hasSearched && users.length === 0 && <p>No users found</p>}

        {users.map((user) => (
          <div key={user.id}>
            <span>{user.name}</span>

            <button
              type="button"
              onClick={() => handleAddFriend(user.id)}
              disabled={sendingTo !== null || sentIds.includes(user.id)}
            >
              {sentIds.includes(user.id)
                ? 'Request Sent'
                : sendingTo === user.id
                  ? 'Sending...'
                  : 'Add Friend'}
            </button>
          </div>
        ))}
      </section>

      {/* SECTION 2: My Friends */}
      <section>
        <h2>My Friends</h2>

        {friendsLoading && <p>Loading friends...</p>}

        {friendsError && <p>{friendsError}</p>}

        {!friendsLoading && !friendsError && friends.length === 0 && (
          <p>You have no friends yet</p>
        )}

        {friends.map((friend) => (
          <div key={friend.friendshipId}>
            <span>{friend.user.name}</span>

            <button
              type="button"
              disabled={removingFriendId !== null}
              onClick={() => handleRemoveFriend(friend.user.id)}
            >
              {removingFriendId === friend.user.id
                ? 'Removing...'
                : 'Remove Friend'}
            </button>

            <button
              type="button"
              onClick={() => handleOpenChat(friend.user.id)}
              disabled={openingChatId !== null}
            >
              {openingChatId === friend.user.id ? 'Opening...' : 'Message'}
            </button>
          </div>
        ))}
      </section>

      {/* SECTION 3: Friend Requests */}
      <section>
        <h2>Friend Requests</h2>

        {requestsLoading && <p>Loading requests...</p>}

        {requestsError && <p>{requestsError}</p>}

        {!requestsLoading && !requestsError && requests.length === 0 && (
          <p>No pending requests</p>
        )}

        {requests.map((request) => (
          <div key={request.id}>
            <span>{request.sender.name}</span>

            <button
              type="button"
              disabled={processingRequestId !== null}
              onClick={() => handleRequestAction(request.id, 'accept')}
            >
              {processingRequestId === request.id ? 'Processing...' : 'Accept'}
            </button>

            <button
              type="button"
              disabled={processingRequestId !== null}
              onClick={() => handleRequestAction(request.id, 'reject')}
            >
              Reject
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
