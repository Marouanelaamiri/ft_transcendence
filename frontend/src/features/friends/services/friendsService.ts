import { API_BASE_URL } from '../../workspace/config/api';

export async function getFriends(token: string) {
  const response = await fetch(`${API_BASE_URL}/friends`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to load friends');
  }

  return await response.json();
}

export async function searchUsers(token: string, query: string) {
  const response = await fetch(
    `${API_BASE_URL}/friends/search?q=${encodeURIComponent(query)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Failed to search users');
  }

  return await response.json();
}

export async function sendFriendRequest(token: string, receiverId: string) {
  const response = await fetch(`${API_BASE_URL}/friends/requests`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ receiverId }),
  });

  if (!response.ok) {
    throw new Error('Failed to send friend request');
  }

  return await response.json();
}

export async function getReceivedRequests(token: string) {
  const response = await fetch(`${API_BASE_URL}/friends/requests`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to load friend requests');
  }

  return await response.json();
}

export async function acceptFriendRequest(token: string, requestId: string) {
  const response = await fetch(
    `${API_BASE_URL}/friends/requests/${requestId}/accept`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Failed to accept friend request');
  }

  return await response.json();
}

export async function rejectFriendRequest(token: string, requestId: string) {
  const response = await fetch(
    `${API_BASE_URL}/friends/requests/${requestId}/reject`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Failed to reject friend request');
  }

  return await response.json();
}

export async function removeFriend(token: string, friendUserId: string) {
  const response = await fetch(`${API_BASE_URL}/friends/${friendUserId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to remove friend');
  }

  return await response.json();
}
