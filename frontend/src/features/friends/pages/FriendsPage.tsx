import { useEffect, useState, type FormEvent } from 'react';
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
import { useNavigate } from 'react-router-dom';
import { createConversation } from '../../chat/services/chatService';

// Type dyal user li kayrje3 mn Backend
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
  const { accessToken } = useAuth();

  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendsError, setFriendsError] = useState('');
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(
    null,
  );
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null);
  const navigate = useNavigate();

  const [openingChatId, setOpeningChatId] = useState<string | null>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!accessToken) {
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
      const data: User[] = await searchUsers(accessToken, text);

      setUsers(data);
      setHasSearched(true);
    } catch {
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddFriend(receiverId: string) {
    if (!accessToken || sendingTo !== null || sentIds.includes(receiverId)) {
      return;
    }

    setSendingTo(receiverId);
    setError('');

    try {
      await sendFriendRequest(accessToken, receiverId);

      setSentIds((current) => [...current, receiverId]);
    } catch {
      setError('Failed to send friend request');
    } finally {
      setSendingTo(null);
    }
  }

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    getFriends(accessToken)
      .then((data: Friend[]) => {
        if (active) setFriends(data);
      })
      .catch(() => {
        if (active) setFriendsError('Failed to load friends');
      })
      .finally(() => {
        if (active) setFriendsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    getReceivedRequests(accessToken)
      .then((data: FriendRequest[]) => {
        if (active) setRequests(data);
      })
      .catch(() => {
        if (active) setRequestsError('Failed to load requests');
      })
      .finally(() => {
        if (active) setRequestsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  async function handleRequestAction(
    requestId: string,
    action: 'accept' | 'reject',
  ) {
    if (!accessToken || processingRequestId !== null) return;

    setProcessingRequestId(requestId);
    setRequestsError('');

    try {
      if (action === 'accept') {
        await acceptFriendRequest(accessToken, requestId);
      } else {
        await rejectFriendRequest(accessToken, requestId);
      }

      setRequests((current) =>
        current.filter((request) => request.id !== requestId),
      );

      if (action === 'accept') {
        try {
          const updatedFriends: Friend[] = await getFriends(accessToken);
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

  async function handleRemoveFriend(friendUserId: string) {
    if (!accessToken || removingFriendId !== null) return;

    setRemovingFriendId(friendUserId);
    setFriendsError('');

    try {
      await removeFriend(accessToken, friendUserId);

      setFriends((current) =>
        current.filter((friend) => friend.user.id !== friendUserId),
      );
    } catch {
      setFriendsError('Failed to remove friend');
    } finally {
      setRemovingFriendId(null);
    }
  }

  async function handleOpenChat(friendUserId: string) {
    if (!accessToken || openingChatId !== null) return;

    setOpeningChatId(friendUserId);
    setFriendsError('');

    try {
      const conversation = await createConversation(accessToken, friendUserId);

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
