import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  getFriends,
  searchUsers,
  sendFriendRequest,
} from '../services/friendsService';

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
          </div>
        ))}
      </section>
    </div>
  );
}
