import { API_BASE_URL } from '../../workspace/config/api';

export async function createConversation(otherUserId: string) {
  const response = await fetch(`${API_BASE_URL}/chat/conversations`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ otherUserId }),
  });

  if (!response.ok) {
    throw new Error('Failed to create conversation');
  }

  return await response.json();
}

export async function getMessages(
  conversationId: string,
  before?: string,
  limit = 50,
) {
  const params = new URLSearchParams({
    limit: String(limit),
  });

  if (before) {
    params.set('before', before);
  }

  const response = await fetch(
    `${API_BASE_URL}/chat/conversations/${conversationId}/messages?${params.toString()}`,
    {
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to load messages');
  }

  return response.json();
}

export async function sendMessage(conversationId: string, content: string) {
  const response = await fetch(
    `${API_BASE_URL}/chat/conversations/${conversationId}/messages`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
    },
  );

  if (response.status === 422) {
    throw new Error('TOXIC_MESSAGE');
  }

  if (!response.ok) {
    throw new Error('Failed to send message');
  }

  return await response.json();
}

export interface ConversationUser {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface LastMessage {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userAId: string | null;
  userBId: string | null;
  userA: ConversationUser | null;
  userB: ConversationUser | null;
  createdAt: string;
  updatedAt: string;
  lastMessage: LastMessage | null;
  isFriend: boolean;
}

export async function getConversations(): Promise<Conversation[]> {
  const response = await fetch(`${API_BASE_URL}/chat/conversations`, {
    method: 'GET',
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to load conversations');
  }

  return response.json();
}

export async function getUnreadMessagesCount(
  conversationId: string,
): Promise<number> {
  const response = await fetch(
    `${API_BASE_URL}/chat/conversations/${conversationId}/unread-count`,
    { credentials: 'include' },
  );

  if (!response.ok) {
    throw new Error('Failed to load unread messages count');
  }

  const data: { unreadCount: number } = await response.json();
  return data.unreadCount;
}

export async function markConversationRead(
  conversationId: string,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/chat/conversations/${conversationId}/read`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to mark messages as read');
  }
}
