import { API_BASE_URL } from "../../workspace/config/api";

export async function createConversation(
  token: string,
  otherUserId: string,
) {
  const response = await fetch(`${API_BASE_URL}/chat/conversations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ otherUserId }),
  });

  if (!response.ok) {
    throw new Error("Failed to create conversation");
  }

  return await response.json();
}