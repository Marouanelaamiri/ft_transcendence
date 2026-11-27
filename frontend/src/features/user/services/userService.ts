import { API_BASE_URL } from "../../workspace/config/api";

export async function getMyProfile(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch profile.");
  }

  return response.json();
}

export async function updateMyProfile(
  accessToken: string,
  data: { name?: string; avatarUrl?: string | null },
) {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to update profile.");
  }

  return response.json();
}

export async function uploadMyAvatar(accessToken: string, file: File) {
  const formData = new FormData();
  formData.append("avatar", file);

  const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Failed to upload avatar.");
  }

  return response.json();
}

export async function getMyAvatar(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch avatar.");
  }

  return response.blob();
}

export async function deleteMyAvatar(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to delete avatar.");
  }

  return response.json();
}

export async function changeMyPassword(
  accessToken: string,
  data: { currentPassword: string; newPassword: string },
) {
  const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new Error(message || "Failed to update password.");
  }

  return result;
}

export async function setupTwoFactor(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/auth/2fa/setup`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to start 2FA setup.");
  }

  return result as { qrCode: string; message: string };
}

export async function verifyTwoFactor(accessToken: string, code: string) {
  const response = await fetch(`${API_BASE_URL}/auth/2fa/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ code }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Invalid verification code.");
  }

  return result;
}

export async function disableTwoFactor(accessToken: string, code: string) {
  const response = await fetch(`${API_BASE_URL}/auth/2fa/disable`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ code }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to disable 2FA.");
  }

  return result;
}

export async function getActivities(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/activity/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    console.error(response.status, error);

    throw new Error("Failed to fetch activities.");
  }

  return response.json();
}

export async function getActiveTime(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/activity-session/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch active time.");
  }

  return response.json();
}
