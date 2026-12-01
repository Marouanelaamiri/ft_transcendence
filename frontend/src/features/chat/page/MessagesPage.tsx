
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useChatInbox } from '../context/ChatInboxContext';

export default function MessagesPage() {
  const { user } = useAuth();

  const {
    conversations,
    unreadCounts,
    loading,
    error,
    socketError,
    refreshInbox,
  } = useChatInbox();

  useEffect(() => {
    void refreshInbox();
  }, [refreshInbox]);

  return (
    <div>
      <h1>Messages</h1>

      {loading && <p>Loading conversations...</p>}
      {error && <p role="alert">{error}</p>}
      {socketError && <p role="status">{socketError}</p>}

      {!loading && !error && conversations.length === 0 && (
        <div>
          <p>No conversations yet</p>
          <Link to="/friends">Go to Friends</Link>
        </div>
      )}

      {!loading &&
        user &&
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
                {unread == null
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
