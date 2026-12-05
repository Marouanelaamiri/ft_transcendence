import { API_BASE_URL } from "../../workspace/config/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RegisterResponse = {
  status:
    "REGISTRATION_SUCCESS" | "EMAIL_NOT_VERIFIED" | "EMAIL_ALREADY_VERIFIED";
  message: string;
  email?: string;
};

export async function loginUser(
  email: string,
  password: string,
  twoFactorCode?: string,
) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email, password, twoFactorCode }),
  });

  if (!response.ok) {
    const result = await response.json();

    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new ApiError(message || "Login failed.", result.code);
  }

  return response.json();
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, email, password }),
  });

  if (!response.ok) {
    const result = await response.json();
    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new Error(message || "Registration failed.");
  }

  return response.json();
}

export async function forgotPassword(email: string) {
  const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const result = await response.json();
    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new Error(message || "Failed to request password reset.");
  }

  return response.json();
}

export async function resetPassword(token: string, newPassword: string) {
  const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token, newPassword }),
  });

  if (!response.ok) {
    const result = await response.json();
    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new Error(message || "Failed to reset password.");
  }

  return response.json();
}

export async function verifyEmail(token: string) {
  const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token }),
  });

  if (!response.ok) {
    const result = await response.json();
    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new Error(message || "Email verification failed.");
  }

  return response.json();
}

export async function resendVerification(email: string) {
  const response = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const result = await response.json();
    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new Error(message || "Failed to resend verification email.");
  }

  return response.json();
}
