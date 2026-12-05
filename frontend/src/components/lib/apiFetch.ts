export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const response = await fetch(input, {
    ...init,
    credentials: "include",
  });

  if (response.status === 401 || response.status === 403) {
    const data = await response
      .clone()
      .json()
      .catch(() => null);

    if (data?.code === "USER_BANNED") {
      if (window.location.pathname !== "/banned") {
        window.location.replace("/banned");
      }
      throw new Error("USER_BANNED");
    }

    if (data?.code === "USER_DELETED") {
      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
      throw new Error("USER_DELETED");
    }

    if (data?.code === "INVALID_SESSION") {
      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
      throw new Error("INVALID_SESSION");
    }
  }

  return response;
}
