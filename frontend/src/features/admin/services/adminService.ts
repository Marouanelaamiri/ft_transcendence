import { API_BASE_URL } from "../../workspace/config/api";
import type {
    adminAuditLog,
  AdminUser,
  AdminWorkspace,
  AdminWrokspaceDetails,
  WorkspaceRole,
} from "../types/admin.types";

export async function getUsers(): Promise<AdminUser[]> {
  const response = await fetch(`${API_BASE_URL}/admin/users`, {
    credentials: "include",
  });

  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to retrieve users");
  }
  return response.json();
}

export async function getUserById(id: string): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
    credentials: "include",
  });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to retrieve user");
  }

  return response.json();
}

export async function banUser(id: string, reason: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/admin/users/${id}/ban`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ reason }),
  });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to ban user");
  }
}

export async function unBanUser(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/admin/users/${id}/unban`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to unban user");
  }
}

export async function deleteUser(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to delete user");
  }
}

export async function getWorkspaces(): Promise<AdminWorkspace[]> {
  const response = await fetch(`${API_BASE_URL}/admin/workspaces`, {
    credentials: "include",
  });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to load workspaces");
  }

  return response.json();
}

export async function getWorkspaceById(
  id: string,
): Promise<AdminWrokspaceDetails> {
  const response = await fetch(`${API_BASE_URL}/admin/workspaces/${id}`, {
    credentials: "include",
  });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to load workspce");
  }

  return response.json();
}

export async function suspendWorkspace(
  id: string,
  reason: string,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/admin/workspaces/${id}/suspend`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reason }),
    },
  );
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to suspend workspace");
  }
}

export async function restoredWorkspace(id: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/admin/workspaces/${id}/restore`,
    {
      method: "PATCH",
      credentials: "include",
    },
  );
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to restore workspace");
  }
}

export async function deleteWorkspace(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/admin/workspaces/${id}`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to delete workspace");
  }
}

export async function changeMemberRole(
  workspaceId: string,
  userId: string,
  role: WorkspaceRole,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/admin/workspaces/${workspaceId}/members/${userId}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role }),
    },
  );
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to chnage member role");
  }
}

export async function getAuditLogs(): Promise<adminAuditLog[]> {
  const response = await fetch(
    `${API_BASE_URL}/admin/audit-logs`,
    {
      credentials: "include",
    },
  );
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || "Failed to get audit logs");
  }

  return response.json();
}
