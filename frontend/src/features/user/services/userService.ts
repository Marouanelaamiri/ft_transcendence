import { API_BASE_URL } from "../../workspace/config/api";

export async function getMyProfile() {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch profile.");
  }

  return response.json();
}

export async function updateMyProfile(data: {
  name?: string;
  avatarUrl?: string | null;
}) {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to update profile.");
  }

  return response.json();
}

export async function uploadMyAvatar(file: File) {
  const formData = new FormData();
  formData.append("avatar", file);

  const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Failed to upload avatar.");
  }

  return response.json();
}

// export async function getMyAvatar() {
//   const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
//     credentials: "include",
//   });

//   if (!response.ok) {
//     throw new Error("Failed to fetch avatar.");
//   }

//   return response.blob();
// }

export async function deleteMyAvatar() {
  const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to delete avatar.");
  }

  return response.json();
}

export async function changeMyPassword(data: {
  currentPassword: string;
  newPassword: string;
}) {
  const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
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

export async function setupTwoFactor() {
  const response = await fetch(`${API_BASE_URL}/auth/2fa/setup`, {
    method: "POST",
    credentials: "include",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to start 2FA setup.");
  }

  return result as { qrCode: string; message: string };
}

export async function verifyTwoFactor(code: string) {
  const response = await fetch(`${API_BASE_URL}/auth/2fa/verify`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Invalid verification code.");
  }

  return result;
}

export async function disableTwoFactor(code: string) {
  const response = await fetch(`${API_BASE_URL}/auth/2fa/disable`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to disable 2FA.");
  }

  return result;
}

export async function getActivities() {
  const response = await fetch(`${API_BASE_URL}/activity/me`, {
    credentials: "include",
  });

  if (!response.ok) {
    const error = await response.text();
    console.error(response.status, error);

    throw new Error("Failed to fetch activities.");
  }

  return response.json();
}

export async function getActiveTime() {
  const response = await fetch(`${API_BASE_URL}/activity-session/me`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch active time.");
  }

  return response.json();
}

export async function deleteMyAccount() {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    method: "DELETE",
    credentials: "include",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to delete account.");
  }

  return result;
}
