import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';

import { API_BASE_URL } from '../../workspace/config/api';
import defaultAvatar from '../../../assets/default-avatar.png';

import {
  ArrowLeft,
  MessagesSquare,
  LoaderCircle,
  Check,
  CheckCheck,
  WifiOff,
  Lock,
} from 'lucide-react';

import { useAuth } from '../../../context/AuthContext';
import { useChatInbox } from '../context/ChatInboxContext';

import {
  getMessages,
  sendMessage,
  markConversationRead,
  getConversations,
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

type ScrollIntent = 'bottom' | { top: number; height: number } | null;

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
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}

// Display message time

function formatMessageTime(date: string) {
  return new Date(date).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Check if two messages are from the same day

function isSameDay(first: string, second: string) {
  return new Date(first).toDateString() === new Date(second).toDateString();
}

// Format date separator

function formatMessageDate(date: string) {
  const messageDate = new Date(date);
  const today = new Date();

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (messageDate.toDateString() === today.toDateString()) {
    return 'Today';
  }

  if (messageDate.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }

  return messageDate.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// ==========================================
// CHAT CONTENT
// ==========================================

function ChatContent() {
  const { conversationId } = useParams();
  const { user } = useAuth();

  const {
    refreshInbox,
    conversations,
    onlineUserIds,
    loading: inboxLoading,
    error: inboxError,
  } = useChatInbox();

  // Current conversation

  const currentConversation = conversations.find(
    (conversation) => conversation.id === conversationId,
  );

  // Fail closed until the server confirms
  // an active friendship.

  const canSendMessage = currentConversation?.isFriend === true;

  const isReadOnly = currentConversation?.isFriend === false;

  // Other participant

  const otherUser =
    currentConversation && user
      ? currentConversation.userAId === user.id
        ? currentConversation.userB
        : currentConversation.userA
      : null;

  // Online / Offline presence

  const isOtherUserOnline =
    canSendMessage && otherUser && onlineUserIds !== null
      ? onlineUserIds.has(otherUser.id)
      : null;

  // Messages state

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
      element.scrollHeight - element.scrollTop - element.clientHeight < 100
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

  // ==========================================
  // LOAD MESSAGES AND CONNECT SOCKET.IO
  // ==========================================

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

    // Load latest messages

    async function loadLatestMessages() {
      const version = ++requestVersion;

      try {
        const data: Message[] = await getMessages(id, undefined, PAGE_SIZE);

        if (!active || version !== requestVersion) {
          return;
        }

        if (isNearBottom()) {
          scrollIntentRef.current = 'bottom';
        }

        setMessages((current) => mergeMessages(current, data));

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

    // Mark incoming messages as read

    async function markAsRead() {
      try {
        let success = false;

        // Try Socket.IO first

        if (socket.connected) {
          success = await new Promise<boolean>((resolve) => {
            socket.timeout(5000).emit(
              'message:read',
              {
                conversationId: id,
              },
              (err: Error | null, result?: { ok: boolean }) => {
                resolve(!err && result?.ok === true);
              },
            );
          });
        }

        // REST API fallback

        if (!success) {
          await markConversationRead(id);
        }

        if (active) {
          setReadError('');

          void refreshInbox();
        }
      } catch {
        if (active) {
          setReadError('Failed to mark messages as read');
        }
      }
    }

    // Initial load

    void loadLatestMessages();

    void markAsRead();

    // Socket connected or reconnected

    socket.on('connect', () => {
      if (!active) return;

      setSocketError('');

      void loadLatestMessages();

      void markAsRead();
    });

    // Receive new message

    socket.on('message:receive', (message: Message) => {
      if (!active || message.conversationId !== id) {
        return;
      }

      // Only auto-scroll if user is near bottom

      if (isNearBottom()) {
        scrollIntentRef.current = 'bottom';
      }

      setMessages((current) => mergeMessages(current, [message]));

      void markAsRead();
    });

    // Friend read our messages

    socket.on('message:read', (data: { conversationId: string }) => {
      if (!active || data.conversationId !== id) {
        return;
      }

      void loadLatestMessages();
    });

    // Socket connection error

    socket.on('connect_error', () => {
      if (active) {
        setSocketError('Real-time connection unavailable');
      }
    });

    // Cleanup

    return () => {
      active = false;

      if (activeConversationRef.current === id) {
        activeConversationRef.current = undefined;
      }

      socket.disconnect();
    };
  }, [conversationId, refreshInbox]);

  // ==========================================
  // LOAD OLDER MESSAGES
  // ==========================================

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

      if (activeConversationRef.current !== id) {
        return;
      }

      // Save scroll position before adding old messages

      const element = scrollContainerRef.current;

      if (element) {
        scrollIntentRef.current = {
          top: element.scrollTop,
          height: element.scrollHeight,
        };
      }

      setMessages((current) => mergeMessages(current, olderMessages));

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

  // ==========================================
  // SEND MESSAGE
  // ==========================================

  async function handleSendMessage(content: string) {
    if (!conversationId) {
      throw new Error('Conversation not found');
    }

    // Frontend friendship restriction
    // Backend also verifies this permission

    if (!canSendMessage) {
      throw new Error('You can only chat with friends');
    }

    const id = conversationId;

    try {
      const newMessage: Message = await sendMessage(id, content);

      if (activeConversationRef.current !== id) {
        return;
      }

      // Always scroll to our newest message

      scrollIntentRef.current = 'bottom';

      setMessages((current) => mergeMessages(current, [newMessage]));

      void refreshInbox();
    } catch (error) {
      // Recheck friendship if server rejected message

      void refreshInbox();

      throw error;
    }
  }

  // ==========================================
  // CHAT INTERFACE
  // ==========================================

  return (
    <div
      className="
        flex h-full min-h-0 w-full min-w-0
        flex-col overflow-hidden
        bg-[#111820] text-[#F2F3F7]
      "
    >
      {/* Chat Header */}

      <header
        className="
          flex shrink-0 items-center gap-3
          border-b border-[#26303D]
          bg-[#151C26] px-4 py-4 sm:px-6
        "
      >
        {/* Mobile Back Button */}

        <Link
          to="/messages"
          aria-label="Back to messages"
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl text-[#ABB7C9]
            transition hover:bg-[#26303D]
            hover:text-white
            focus-visible:outline
            focus-visible:outline-2
            focus-visible:outline-[#C4AEFF]
            lg:hidden
          "
        >
          <ArrowLeft size={20} />
        </Link>

        {/* Friend Avatar */}

        <img
          src={
            otherUser?.avatarUrl
              ? `${API_BASE_URL}/uploads/avatars/${otherUser.avatarUrl}`
              : defaultAvatar
          }
          alt={otherUser?.name ?? 'User'}
          className="
            h-11 w-11 shrink-0 rounded-full
            border border-[#354151]
            object-cover
          "
          onError={(event) => {
            if (event.currentTarget.getAttribute('src') !== defaultAvatar) {
              event.currentTarget.src = defaultAvatar;
            }
          }}
        />

        {/* Friend Information */}

        <div className="min-w-0 flex-1">
          <h1
            className="
              truncate text-base
              font-semibold sm:text-lg
            "
          >
            {otherUser?.name ?? 'Conversation'}
          </h1>

          {/* Friend Presence Status */}

          <div
            className="
              mt-1 flex items-center gap-1.5
            "
          >
            {isReadOnly ? (
              <>
                <Lock size={12} className="text-[#718096]" />

                <span className="text-xs text-[#ABB7C9]">
                  No longer friends
                </span>
              </>
            ) : isOtherUserOnline === null ? (
              <span className="text-xs text-[#718096]">Status unavailable</span>
            ) : (
              <>
                <span
                  className={`
                    h-2 w-2 rounded-full

                    ${isOtherUserOnline ? 'bg-green-500' : 'bg-slate-500'}
                  `}
                />

                <span
                  className={`
                    text-xs font-medium

                    ${isOtherUserOnline ? 'text-green-400' : 'text-[#ABB7C9]'}
                  `}
                >
                  {isOtherUserOnline ? 'Online' : 'Offline'}
                </span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Error Messages */}

      {(error || socketError || readError) && (
        <div
          className="
            shrink-0 space-y-2
            border-b border-[#26303D]
            px-4 py-3
          "
        >
          {error && (
            <p
              role="alert"
              className="
                rounded-lg bg-red-500/10
                p-3 text-sm text-red-300
              "
            >
              {error}
            </p>
          )}

          {socketError && (
            <p
              role="status"
              className="
                flex items-center gap-2
                rounded-lg bg-amber-500/10
                p-3 text-sm text-amber-200
              "
            >
              <WifiOff size={16} />

              {socketError}
            </p>
          )}

          {readError && (
            <p
              role="alert"
              className="
                rounded-lg bg-red-500/10
                p-3 text-sm text-red-300
              "
            >
              {readError}
            </p>
          )}
        </div>
      )}

      {/* Scrollable Messages */}

      <div
        ref={scrollContainerRef}
        role="log"
        aria-label="Conversation messages"
        className="
          min-h-0 flex-1 overflow-y-auto
          bg-[#0D1117]
          px-3 py-5 sm:px-6
          [overflow-anchor:none]
        "
      >
        {/* Loading Messages */}

        {loading && (
          <div
            role="status"
            className="
              flex items-center justify-center
              gap-2 py-10
              text-sm text-[#ABB7C9]
            "
          >
            <LoaderCircle
              size={19}
              className="
                animate-spin text-[#C4AEFF]
              "
            />
            Loading messages...
          </div>
        )}

        {/* Pagination */}

        {!loading && hasMore && (
          <div className="mb-6 flex justify-center">
            <button
              type="button"
              onClick={handleLoadOlder}
              disabled={olderLoading}
              className="
                inline-flex min-h-10
                items-center justify-center gap-2
                rounded-full
                border border-[#493777]
                bg-[#201B33]
                px-5 text-xs font-semibold
                text-[#C4AEFF]
                transition hover:bg-[#2B2358]
                focus-visible:outline
                focus-visible:outline-2
                focus-visible:outline-[#C4AEFF]
                disabled:opacity-50
              "
            >
              {olderLoading && (
                <LoaderCircle size={15} className="animate-spin" />
              )}

              {olderLoading ? 'Loading...' : 'Load Older Messages'}
            </button>
          </div>
        )}

        {/* Pagination Error */}

        {olderError && (
          <p
            role="alert"
            className="
              mb-4 text-center
              text-sm text-red-400
            "
          >
            {olderError}
          </p>
        )}

        {/* Empty Chat */}

        {!loading && !error && messages.length === 0 && (
          <div
            className="
                flex h-full flex-col
                items-center justify-center
                text-center
              "
          >
            <div
              className="
                  mb-4 flex h-16 w-16
                  items-center justify-center
                  rounded-2xl bg-[#2B2358]
                "
            >
              <MessagesSquare size={29} className="text-[#C4AEFF]" />
            </div>

            <h2 className="text-lg font-semibold">
              {canSendMessage ? 'Start a conversation' : 'No messages yet'}
            </h2>

            <p
              className="
                  mt-2 max-w-xs
                  text-sm text-[#ABB7C9]
                "
            >
              {canSendMessage
                ? 'Send your first message to get started.'
                : isReadOnly
                  ? 'You must be friends to exchange messages.'
                  : 'There are no messages in this conversation.'}
            </p>
          </div>
        )}

        {/* Message Bubbles */}

        {messages.map((message, index) => {
          const isMine = message.senderId === user?.id;

          const previousMessage = messages[index - 1];

          const showDate =
            !previousMessage ||
            !isSameDay(previousMessage.createdAt, message.createdAt);

          const timeDifference = previousMessage
            ? new Date(message.createdAt).getTime() -
              new Date(previousMessage.createdAt).getTime()
            : Infinity;

          const isGrouped =
            !!previousMessage &&
            !showDate &&
            previousMessage.senderId === message.senderId &&
            timeDifference >= 0 &&
            timeDifference <= 5 * 60 * 1000;

          return (
            <div key={message.id}>
              {/* Date Separator */}

              {showDate && (
                <div
                  className="
                    my-6 flex items-center
                    justify-center gap-4
                  "
                >
                  <div className="h-px flex-1 bg-[#26303D]" />

                  <span
                    className="
                      shrink-0 rounded-full
                      border border-[#26303D]
                      bg-[#151C26]
                      px-4 py-1.5
                      text-xs font-medium
                      text-[#ABB7C9]
                    "
                  >
                    {formatMessageDate(message.createdAt)}
                  </span>

                  <div className="h-px flex-1 bg-[#26303D]" />
                </div>
              )}

              {/* Message Row */}

              <div
                className={`
                  flex min-w-0

                  ${isMine ? 'justify-end' : 'justify-start'}

                  ${isGrouped ? 'mt-1' : 'mt-4'}
                `}
              >
                {/* Message Bubble */}

                <div
                  className={`
                    min-w-0 max-w-[85%]
                    rounded-2xl border
                    px-4 py-2.5 shadow-sm
                    sm:max-w-[70%]

                    ${
                      isMine
                        ? 'rounded-br-sm border-[#493777] bg-[#2B2358]'
                        : 'rounded-bl-sm border-[#26303D] bg-[#1A2430]'
                    }
                  `}
                >
                  {/* Message Content */}

                  <p
                    className="
                      whitespace-pre-wrap
                      text-sm leading-relaxed
                      text-[#F2F3F7]
                      [overflow-wrap:anywhere]
                    "
                  >
                    {message.content}
                  </p>

                  {/* Timestamp and Read Receipt */}

                  <div className="mt-1.5 flex items-center justify-end text-[11px] text-[#ABB7C9]">
                    <span>{formatMessageTime(message.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Message Composer */}

      <div
        className="
          shrink-0
          border-t border-[#26303D]
          bg-[#151C26]
          px-3 py-3 sm:px-5
        "
      >
        {canSendMessage ? (
          <MessageInput onSend={handleSendMessage} />
        ) : (
          <div
            role="status"
            className="
              flex items-center justify-center
              gap-3 rounded-xl
              border border-[#26303D]
              bg-[#111820]
              px-4 py-5
            "
          >
            {/* Lock Icon */}

            <div
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-full bg-[#201B33]
              "
            >
              <Lock size={20} className="text-[#A88AFF]" />
            </div>

            {/* Messaging Restriction Information */}

            <div className="min-w-0">
              <p
                className="
                  text-sm font-semibold
                  text-[#F2F3F7]
                "
              >
                {isReadOnly
                  ? 'Messaging unavailable'
                  : inboxLoading
                    ? 'Checking conversation...'
                    : 'Messaging unavailable'}
              </p>

              <p
                className="
                  mt-1 text-xs
                  leading-relaxed text-[#ABB7C9]
                "
              >
                {isReadOnly
                  ? 'You must be friends to exchange messages.'
                  : inboxLoading
                    ? 'Checking conversation availability...'
                    : inboxError
                      ? 'Unable to verify friendship. Please try again.'
                      : 'Conversation availability could not be verified.'}
              </p>

              {!isReadOnly && !inboxLoading && (
                <button
                  type="button"
                  onClick={() => void refreshInbox()}
                  className="
                    mt-2 text-xs font-medium
                    text-[#C4AEFF]
                    hover:underline
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-[#C4AEFF]
                  "
                >
                  Try again
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// CONVERSATION ACCESS CONTROL
// ==========================================

type ConversationAccessStatus = 'loading' | 'allowed' | 'denied' | 'error';

function ConversationAccess({
  conversationId,
  userId,
}: {
  conversationId: string;
  userId: string;
}) {
  const [status, setStatus] = useState<ConversationAccessStatus>('loading');

  const [attempt, setAttempt] = useState(0);

  // Verify conversation access before mounting chat

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      setStatus('loading');

      try {
        // Get conversations belonging to connected user

        const conversations = await getConversations();

        if (!active) return;

        // Check if conversation belongs to current user

        const hasAccess = conversations.some(
          (conversation) =>
            conversation.id === conversationId &&
            (conversation.userAId === userId ||
              conversation.userBId === userId),
        );

        setStatus(hasAccess ? 'allowed' : 'denied');
      } catch {
        if (active) {
          setStatus('error');
        }
      }
    }

    void checkAccess();

    // Cleanup

    return () => {
      active = false;
    };
  }, [conversationId, userId, attempt]);

  // Checking permissions

  if (status === 'loading') {
    return (
      <div
        className="
          flex h-full flex-1
          items-center justify-center gap-3
          text-sm text-[#ABB7C9]
        "
      >
        <LoaderCircle
          size={22}
          className="
            animate-spin text-[#A88AFF]
          "
        />
        Checking conversation access...
      </div>
    );
  }

  // Unauthorized conversation

  if (status === 'denied') {
    return <Navigate to="/messages" replace />;
  }

  // API error

  if (status === 'error') {
    return (
      <div
        className="
          flex h-full flex-1 flex-col
          items-center justify-center
          gap-4 p-6 text-center
        "
      >
        <Lock size={32} className="text-[#ABB7C9]" />

        <h2 className="text-lg font-semibold">Unable to verify access</h2>

        <button
          type="button"
          onClick={() => setAttempt((current) => current + 1)}
          className="
            rounded-lg
            border border-[#7649FF]
            bg-[#121A23]
            px-4 py-2
            text-sm font-semibold text-white
            hover:bg-[#211A35]
          "
        >
          Try again
        </button>

        <Link to="/messages" className="text-sm text-[#ABB7C9]">
          Back to messages
        </Link>
      </div>
    );
  }

  // Only mount chat after access is verified

  return <ChatContent />;
}

// ==========================================
// CHAT PAGE ENTRY POINT
// ==========================================

export default function ChatPage() {
  const { conversationId } = useParams();

  const { user } = useAuth();

  // Redirect if no conversation or connected user

  if (!conversationId || !user?.id) {
    return <Navigate to="/messages" replace />;
  }

  return (
    <ConversationAccess
      key={`${user.id}:${conversationId}`}
      conversationId={conversationId}
      userId={user.id}
    />
  );
}
