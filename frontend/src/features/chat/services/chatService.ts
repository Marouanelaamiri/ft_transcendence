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

export async function getMessages(conversationId: string) {
  const response = await fetch(
    `${API_BASE_URL}/chat/conversations/${conversationId}/messages`,
    {
      method: 'GET',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to load messages');
  }

  return await response.json();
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

  if (!response.ok) {
    throw new Error('Failed to send message');
  }

  return await response.json();
}
