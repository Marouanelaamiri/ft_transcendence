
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
  refreshInbox: () => Promise<void>;
}

const ChatInboxContext =
  createContext<ChatInboxContextValue | null>(null);

export function ChatInboxProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { isAuthenticated, user } = useAuth();

  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  const [unreadCounts, setUnreadCounts] =
    useState<Record<string, number | null>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketError, setSocketError] = useState('');

  const activeRef = useRef(false);
  const versionRef = useRef(0);

  const refreshInbox = useCallback(async () => {
    if (!activeRef.current) return;

    const version = ++versionRef.current;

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
      setLoading(false);
      setError('');
      setSocketError('');
      return;
    }

    activeRef.current = true;

    setConversations([]);
    setUnreadCounts({});
    setLoading(true);
    setError('');
    setSocketError('');

    void refreshInbox();

    const socket = connectChatSocket();

    socket.on('connect', () => {
      setSocketError('');
      void refreshInbox();
    });

    socket.on('message:receive', () => {
      void refreshInbox();
    });

    socket.on('message:read', () => {
      void refreshInbox();
    });

    socket.on('connect_error', () => {
      setSocketError('Chat real-time unavailable');
    });

    const refreshOnFocus = () => {
      void refreshInbox();
    };

    const refreshOnVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshInbox();
      }
    };

    window.addEventListener('focus', refreshOnFocus);
    document.addEventListener(
      'visibilitychange',
      refreshOnVisible,
    );

    return () => {
      activeRef.current = false;
      versionRef.current++;

      socket.disconnect();
      window.removeEventListener('focus', refreshOnFocus);
      document.removeEventListener(
        'visibilitychange',
        refreshOnVisible,
      );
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
    throw new Error(
      'useChatInbox must be used inside ChatInboxProvider',
    );
  }

  return context;
}
