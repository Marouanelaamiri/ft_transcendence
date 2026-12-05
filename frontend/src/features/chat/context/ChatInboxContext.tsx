import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '../../../context/AuthContext';

import {
  getConversations,
  getUnreadMessagesCount,
  type Conversation,
} from '../services/chatService';

import { connectChatSocket } from '../services/chatSocket';

interface ChatInboxContextValue {
  conversations: Conversation[];
  unreadCounts: Record<string, number | null>;
  totalUnread: number;
  loading: boolean;
  error: string;
  socketError: string;
  friendshipRevision: number;

  // Presence
  onlineUserIds: ReadonlySet<string> | null;

  refreshInbox: () => Promise<void>;
}

const ChatInboxContext = createContext<ChatInboxContextValue | null>(null);

export function ChatInboxProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [friendshipRevision, setFriendshipRevision] = useState(0);

  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [unreadCounts, setUnreadCounts] = useState<
    Record<string, number | null>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketError, setSocketError] = useState('');

  // null means presence is not available yet
  const [onlineUserIds, setOnlineUserIds] =
    useState<ReadonlySet<string> | null>(null);

  const activeRef = useRef(false);
  const versionRef = useRef(0);

  // Refresh conversations and unread messages
  const refreshInbox = useCallback(async () => {
    if (!activeRef.current) return;

    const version = ++versionRef.current;

    try {
      const data = await getConversations();

      const counts = await Promise.all(
        data.map(async (conversation) => {
          try {
            const count = await getUnreadMessagesCount(conversation.id);

            return [conversation.id, count] as const;
          } catch {
            return [conversation.id, null] as const;
          }
        }),
      );

      if (!activeRef.current || version !== versionRef.current) {
        return;
      }

      setConversations(data);
      setUnreadCounts(Object.fromEntries(counts));
      setError('');
    } catch {
      if (activeRef.current && version === versionRef.current) {
        setError('Failed to load conversations');
      }
    } finally {
      if (activeRef.current && version === versionRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      activeRef.current = false;
      versionRef.current++;

      setConversations([]);
      setUnreadCounts({});
      setOnlineUserIds(null);

      setLoading(false);
      setError('');
      setSocketError('');

      return;
    }

    activeRef.current = true;

    setConversations([]);
    setUnreadCounts({});
    setOnlineUserIds(null);

    setLoading(true);
    setError('');
    setSocketError('');

    void refreshInbox();

    const socket = connectChatSocket();

    let active = true;
    let presenceVersion = 0;

    let pendingPresenceChanges: Map<string, boolean> | null = null;

    // Get initial online friends from Backend
    function refreshPresence() {
      if (!active || !socket.connected || pendingPresenceChanges !== null) {
        return;
      }

      const version = ++presenceVersion;

      const changes = new Map<string, boolean>();
      pendingPresenceChanges = changes;

      socket
        .timeout(5000)
        .emit(
          'presence:list',
          (err: Error | null, response?: { userIds: string[] }) => {
            if (!active || !socket.connected || version !== presenceVersion) {
              return;
            }

            pendingPresenceChanges = null;

            if (
              err ||
              !Array.isArray(response?.userIds) ||
              !response.userIds.every((id) => typeof id === 'string')
            ) {
              setOnlineUserIds(null);
              return;
            }

            const nextOnlineUsers = new Set(response.userIds);

            // Preserve presence events received
            // while waiting for the snapshot
            changes.forEach((online, userId) => {
              if (online) {
                nextOnlineUsers.add(userId);
              } else {
                nextOnlineUsers.delete(userId);
              }
            });

            setOnlineUserIds(nextOnlineUsers);
          },
        );
    }

    // Update presence in real time
    function updatePresence(userId: string, online: boolean) {
      if (!active || typeof userId !== 'string') {
        return;
      }

      pendingPresenceChanges?.set(userId, online);

      setOnlineUserIds((current) => {
        if (current === null) return current;

        const next = new Set(current);

        if (online) {
          next.add(userId);
        } else {
          next.delete(userId);
        }

        return next;
      });
    }

    // Socket connected or reconnected
    socket.on('connect', () => {
      if (!active) return;

      setSocketError('');

      setFriendshipRevision((current) => current + 1);

      void refreshInbox();
      refreshPresence();
    });

    // Friend connected
    socket.on('user:online', (data: { userId: string }) => {
      if (!data?.userId) return;

      updatePresence(data.userId, true);
    });

    // Friend disconnected
    socket.on('user:offline', (data: { userId: string }) => {
      if (!data?.userId) return;

      updatePresence(data.userId, false);
    });

    // Friendship removed or accepted
    socket.on('friendship:changed', (data: { otherUserId: string }) => {
      if (!active || typeof data?.otherUserId !== 'string') {
        return;
      }

      const otherUserId = data.otherUserId;

      // Temporarily lock affected conversation
      // until the server confirms friendship status
      setConversations((current) =>
        current.map((conversation) =>
          conversation.userAId === otherUserId ||
          conversation.userBId === otherUserId
            ? {
                ...conversation,
                isFriend: false,
              }
            : conversation,
        ),
      );

      // Invalidate any pending presence snapshot
      presenceVersion++;
      pendingPresenceChanges = null;

      // Remove stale online status
      setOnlineUserIds((current) => {
        if (current === null) return null;

        const next = new Set(current);
        next.delete(otherUserId);

        return next;
      });

      // Refresh the friends list
      setFriendshipRevision((current) => current + 1);

      // Get current server state
      void refreshInbox();
      refreshPresence();
    });

    // Incoming message
    socket.on('message:receive', () => {
      void refreshInbox();
    });

    // Read receipt
    socket.on('message:read', () => {
      void refreshInbox();
    });

    // Socket disconnected
    socket.on('disconnect', () => {
      if (!active) return;

      presenceVersion++;
      pendingPresenceChanges = null;

      setOnlineUserIds(null);
    });

    socket.on('connect_error', () => {
      if (!active) return;

      presenceVersion++;
      pendingPresenceChanges = null;

      setSocketError('Chat real-time unavailable');
      setOnlineUserIds(null);
    });

    // Refresh when returning to the application
    const refreshOnFocus = () => {
      void refreshInbox();
      refreshPresence();
    };

    const refreshOnVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshInbox();
        refreshPresence();
      }
    };

    window.addEventListener('focus', refreshOnFocus);

    document.addEventListener('visibilitychange', refreshOnVisible);

    // Periodic synchronization for friendship changes
    const presenceInterval = window.setInterval(refreshPresence, 30_000);

    // Cleanup
    return () => {
      active = false;
      activeRef.current = false;

      versionRef.current++;
      presenceVersion++;

      pendingPresenceChanges = null;

      window.clearInterval(presenceInterval);

      socket.removeAllListeners();
      socket.disconnect();

      window.removeEventListener('focus', refreshOnFocus);

      document.removeEventListener('visibilitychange', refreshOnVisible);
    };
  }, [isAuthenticated, user?.id, refreshInbox]);

  const totalUnread = Object.values(unreadCounts).reduce<number>(
    (sum, count) => sum + (count ?? 0),
    0,
  );

  return (
    <ChatInboxContext.Provider
      value={{
        conversations,
        unreadCounts,
        totalUnread,
        loading,
        error,
        socketError,
        onlineUserIds,
        friendshipRevision,
        refreshInbox,
      }}
    >
      {children}
    </ChatInboxContext.Provider>
  );
}

export function useChatInbox() {
  const context = useContext(ChatInboxContext);

  if (!context) {
    throw new Error('useChatInbox must be used inside ChatInboxProvider');
  }

  return context;
}
