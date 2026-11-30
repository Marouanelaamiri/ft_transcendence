import { API_BASE_URL } from '../../workspace/config/api';

export async function getFriends() {
  const response = await fetch(`${API_BASE_URL}/friends`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to load friends');
  }

  return await response.json();
}

export async function searchUsers(query: string) {
  const response = await fetch(
    `${API_BASE_URL}/friends/search?q=${encodeURIComponent(query)}`,
    {
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to search users');
  }

  return await response.json();
}

export async function sendFriendRequest(receiverId: string) {
  const response = await fetch(`${API_BASE_URL}/friends/requests`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ receiverId }),
  });

  if (!response.ok) {
    throw new Error('Failed to send friend request');
  }

  return await response.json();
}

export async function getReceivedRequests() {
  const response = await fetch(`${API_BASE_URL}/friends/requests`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to load friend requests');
  }

  return await response.json();
}

export async function acceptFriendRequest(requestId: string) {
  const response = await fetch(
    `${API_BASE_URL}/friends/requests/${requestId}/accept`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to accept friend request');
  }

  return await response.json();
}

export async function rejectFriendRequest(requestId: string) {
  const response = await fetch(
    `${API_BASE_URL}/friends/requests/${requestId}/reject`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to reject friend request');
  }

  return await response.json();
}

export async function removeFriend(friendUserId: string) {
  const response = await fetch(`${API_BASE_URL}/friends/${friendUserId}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to remove friend');
  }

  return await response.json();
}

export async function getSentRequests() {
  const response = await fetch(`${API_BASE_URL}/friends/requests/sent`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to load sent requests');
  }

  return await response.json();
}
