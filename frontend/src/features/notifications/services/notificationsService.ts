
import { API_BASE_URL } from '../../workspace/config/api';

export interface Notification {
  id: string;
  type: string;
  referenceId: string | null;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
}

export async function getNotifications(): Promise<Notification[]> {
  const response = await fetch(`${API_BASE_URL}/notifications`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to load notifications');
  }

  return response.json();
}

export async function getUnreadCount(): Promise<{ unreadCount: number }> {
  const response = await fetch(
    `${API_BASE_URL}/notifications/unread-count`,
    {
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to load unread count');
  }

  return response.json();
}

export async function markNotificationAsRead(id: string) {
  const response = await fetch(
    `${API_BASE_URL}/notifications/${id}/read`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to mark notification as read');
  }

  return response.json();
}

export async function markAllNotificationsAsRead() {
  const response = await fetch(
    `${API_BASE_URL}/notifications/read-all`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error('Failed to mark all notifications as read');
  }

  return response.json();
}
