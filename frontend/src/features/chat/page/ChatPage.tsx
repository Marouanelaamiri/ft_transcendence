
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';

import {
  getMessages,
  sendMessage,
  markConversationRead,
} from '../services/chatService';

import { connectChatSocket } from '../services/chatSocket';
import MessageInput from '../components/MessageInput';

const PAGE_SIZE = 50;

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readAt: string | null;
}

type ScrollIntent =
  | 'bottom'
  | { top: number; height: number }
  | null;

// Prevent duplicate messages
function mergeMessages(current: Message[], incoming: Message[]) {
  const byId = new Map<string, Message>();

  for (const message of current) {
    byId.set(message.id, message);
  }

  for (const message of incoming) {
    const previous = byId.get(message.id);

    byId.set(message.id, {
      ...previous,
      ...message,
      readAt: message.readAt ?? previous?.readAt ?? null,
    });
  }

  return [...byId.values()].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) ||
      a.id.localeCompare(b.id),
  );
}

// Display message time
function formatMessageTime(date: string) {
  return new Date(date).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ChatPage() {
  const { conversationId } = useParams();
  const { user } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketError, setSocketError] = useState('');
  const [readError, setReadError] = useState('');

  // Pagination
  const [hasMore, setHasMore] = useState(false);
  const [olderLoading, setOlderLoading] = useState(false);
  const [olderError, setOlderError] = useState('');

  // Scroll refs
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollIntentRef = useRef<ScrollIntent>('bottom');
  const activeConversationRef = useRef(conversationId);

  // Check if user is near bottom
  function isNearBottom() {
    const element = scrollContainerRef.current;

    if (!element) return true;

    return (
      element.scrollHeight -
        element.scrollTop -
        element.clientHeight <
      100
    );
  }

  // Apply scroll adjustment after React renders messages
  useLayoutEffect(() => {
    const element = scrollContainerRef.current;
    const intent = scrollIntentRef.current;

    if (!element || !intent) return;

    if (intent === 'bottom') {
      element.scrollTop = element.scrollHeight;
    } else {
      // Preserve position after prepending older messages
      const addedHeight = element.scrollHeight - intent.height;
      element.scrollTop = intent.top + addedHeight;
    }

    scrollIntentRef.current = null;
  }, [messages]);

  // Load messages and connect Socket.IO
  useEffect(() => {
    activeConversationRef.current = conversationId;

    if (!conversationId) {
      setMessages([]);
      setLoading(false);
      setHasMore(false);
      setError('Conversation not found');
      return;
    }

    const id = conversationId;
    let active = true;
    let initialPageLoaded = false;
    let requestVersion = 0;

    const socket = connectChatSocket();

    scrollIntentRef.current = 'bottom';

    setMessages([]);
    setLoading(true);
    setError('');
    setSocketError('');
    setReadError('');
    setHasMore(false);
    setOlderLoading(false);
    setOlderError('');

    async function loadLatestMessages() {
      const version = ++requestVersion;

      try {
        const data: Message[] = await getMessages(
          id,
          undefined,
          PAGE_SIZE,
        );

        if (!active || version !== requestVersion) return;

        if (isNearBottom()) {
          scrollIntentRef.current = 'bottom';
        }

        setMessages((current) =>
          mergeMessages(current, data),
        );

        if (!initialPageLoaded) {
          setHasMore(data.length === PAGE_SIZE);
          initialPageLoaded = true;
        }

        setError('');
      } catch {
        if (active && version === requestVersion) {
          setError('Failed to load messages');
        }
      } finally {
        if (active && version === requestVersion) {
          setLoading(false);
        }
      }
    }

    async function markAsRead() {
      try {
        let success = false;

        if (socket.connected) {
          success = await new Promise<boolean>((resolve) => {
            socket.timeout(5000).emit(
              'message:read',
              { conversationId: id },
              (
                err: Error | null,
                result?: { ok: boolean },
              ) => {
                resolve(!err && result?.ok === true);
              },
            );
          });
        }

        if (!success) {
          await markConversationRead(id);
        }

        if (active) setReadError('');
      } catch {
        if (active) {
          setReadError('Failed to mark messages as read');
        }
      }
    }

    // Initial load
    void loadLatestMessages();
    void markAsRead();

    socket.on('connect', () => {
      if (!active) return;

      setSocketError('');
      void loadLatestMessages();
      void markAsRead();
    });

    // Receive new message
    socket.on('message:receive', (message: Message) => {
      if (!active || message.conversationId !== id) return;

      // Only auto-scroll if user is already near bottom
      if (isNearBottom()) {
        scrollIntentRef.current = 'bottom';
      }

      setMessages((current) =>
        mergeMessages(current, [message]),
      );

      void markAsRead();
    });

    // Friend read our messages
    socket.on(
      'message:read',
      (data: { conversationId: string }) => {
        if (!active || data.conversationId !== id) return;

        void loadLatestMessages();
      },
    );

    socket.on('connect_error', () => {
      if (active) {
        setSocketError('Real-time connection unavailable');
      }
    });

    return () => {
      active = false;

      if (activeConversationRef.current === id) {
        activeConversationRef.current = undefined;
      }

      socket.disconnect();
    };
  }, [conversationId]);

  // Load older messages
  async function handleLoadOlder() {
    if (
      !conversationId ||
      loading ||
      olderLoading ||
      !hasMore ||
      messages.length === 0
    ) {
      return;
    }

    const id = conversationId;
    const oldestMessageId = messages[0].id;

    setOlderLoading(true);
    setOlderError('');

    try {
      const olderMessages: Message[] = await getMessages(
        id,
        oldestMessageId,
        PAGE_SIZE,
      );

      if (activeConversationRef.current !== id) return;

      // Save scroll position just before adding old messages
      const element = scrollContainerRef.current;

      if (element) {
        scrollIntentRef.current = {
          top: element.scrollTop,
          height: element.scrollHeight,
        };
      }

      setMessages((current) =>
        mergeMessages(current, olderMessages),
      );

      setHasMore(olderMessages.length === PAGE_SIZE);
    } catch {
      if (activeConversationRef.current === id) {
        setOlderError('Failed to load older messages');
      }
    } finally {
      if (activeConversationRef.current === id) {
        setOlderLoading(false);
      }
    }
  }

  // Send message
  async function handleSendMessage(content: string) {
    if (!conversationId) {
      throw new Error('Conversation not found');
    }

    const id = conversationId;
    const newMessage: Message = await sendMessage(id, content);

    if (activeConversationRef.current !== id) return;

    // Always scroll to our newest message
    scrollIntentRef.current = 'bottom';

    setMessages((current) =>
      mergeMessages(current, [newMessage]),
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '70vh',
        minHeight: 350,
        gap: 12,
      }}
    >
      <h1>Chat</h1>

      {error && <p>{error}</p>}
      {socketError && <p>{socketError}</p>}
      {readError && <p>{readError}</p>}

      {/* Scrollable messages container */}
      <div
        ref={scrollContainerRef}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: 12,
          border: '1px solid #26303D',
          borderRadius: 12,
        }}
      >
        {loading && <p>Loading messages...</p>}

        {!loading && hasMore && (
          <button
            type="button"
            onClick={handleLoadOlder}
            disabled={olderLoading}
          >
            {olderLoading
              ? 'Loading...'
              : 'Load Older Messages'}
          </button>
        )}

        {olderError && <p>{olderError}</p>}

        {!loading && !error && messages.length === 0 && (
          <p>No messages yet</p>
        )}

        {/* Message bubbles */}
        {messages.map((message) => {
          const isMine = message.senderId === user?.id;

          return (
            <div
              key={message.id}
              style={{
                display: 'flex',
                justifyContent: isMine
                  ? 'flex-end'
                  : 'flex-start',
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  maxWidth: '78%',
                  padding: '10px 14px',
                  borderRadius: 14,
                  backgroundColor: isMine
                    ? '#2B2358'
                    : '#1A2430',
                  border: '1px solid #26303D',
                  overflowWrap: 'anywhere',
                }}
              >
                <p style={{ margin: 0 }}>
                  {message.content}
                </p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 8,
                    marginTop: 6,
                    fontSize: 11,
                    color: '#ABB7C9',
                  }}
                >
                  <span>
                    {formatMessageTime(message.createdAt)}
                  </span>

                  {isMine && (
                    <span>
                      {message.readAt ? 'Seen' : 'Sent'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Input stays outside scroll area */}
      <MessageInput onSend={handleSendMessage} />
    </div>
  );
}
