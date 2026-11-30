
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';

import {
  getConversations,
  getUnreadMessagesCount,
  type Conversation,
} from '../services/chatService';

export default function MessagesPage() {
  const { user } = useAuth();

  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  const [unreadCounts, setUnreadCounts] =
    useState<Record<string, number | null>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadConversations() {
      setLoading(true);
      setError('');

      try {
        const data = await getConversations();

        const counts = await Promise.all(
          data.map(async (conversation) => {
            try {
              const count = await getUnreadMessagesCount(
                conversation.id,
              );

              return [conversation.id, count] as const;
            } catch {
              return [conversation.id, null] as const;
            }
          }),
        );

        if (!active) return;

        setConversations(data);
        setUnreadCounts(Object.fromEntries(counts));
      } catch {
        if (active) {
          setError('Failed to load conversations');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadConversations();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <h1>Messages</h1>

      {loading && <p>Loading conversations...</p>}
      {error && <p>{error}</p>}

      {!loading && !error && conversations.length === 0 && (
        <div>
          <p>No conversations yet</p>
          <Link to="/friends">Go to Friends</Link>
        </div>
      )}

      {!loading && !error && user &&
        conversations.map((conversation) => {
          const otherUser =
            conversation.userAId === user.id
              ? conversation.userB
              : conversation.userA;

          const unread = unreadCounts[conversation.id];

          return (
            <div key={conversation.id}>
              <h3>{otherUser.name}</h3>

              <p>
                {unread === null
                  ? 'Unread count unavailable'
                  : unread > 0
                    ? `${unread} unread messages`
                    : 'All read'}
              </p>

              <Link to={`/messages/${conversation.id}`}>
                Open Chat
              </Link>

              <hr />
            </div>
          );
        })}
    </div>
  );
}
