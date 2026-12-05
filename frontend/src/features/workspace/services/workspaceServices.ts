import { apiFetch } from "../../../components/lib/apiFetch";
import { API_BASE_URL } from "../config/api";

import type {
  Workspace,
  Member,
  Invitation,
  Role,
  WorkspaceListItem,
  InvitationPreview,
  InvitationActionResponse,
  InvitationAction,
  InvitationResponse,
} from "../types/workspaces.types";


async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message;
    throw new Error(
      Array.isArray(message)
        ? message.join(", ")
        : typeof message === "string"
          ? message
          : "Something went wrong",
    );
  }

  return data as T;
}

export async function getWorkspace(
  workspaceId: string
): Promise<Workspace> {
  return api<Workspace>(`/workspace/${workspaceId}`);
}

export async function renameWorkspace(
  workspaceId: string,
  name: string
): Promise<Workspace> {
  return api<Workspace>(`/workspace/${workspaceId}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

export async function deleteWorkspace(
  workspaceId: string
): Promise<void> {
  await api(`/workspace/${workspaceId}`, {
    method: "DELETE",
  });
}

export async function getMembers(
  workspaceId: string
): Promise<Member[]> {
  return api<Member[]>(`/workspace/${workspaceId}/members`);
}

export async function changeMemberRole(
  workspaceId: string,
  userId: string,
  role: Role
): Promise<void> {
  await api(`/workspace/${workspaceId}/members/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export async function removeMember(
  workspaceId: string,
  userId: string
): Promise<void> {
  await api(`/workspace/${workspaceId}/members/${userId}`, {
    method: "DELETE",
  });
}

export async function getInvitations(
  workspaceId: string
): Promise<Invitation[]> {
  return api<Invitation[]>(`/workspace/${workspaceId}/invitations`);
}

export async function inviteMember(
  workspaceId: string,
  email: string,
  role: Role
): Promise<InvitationResponse> {
  return api<InvitationResponse>(`/workspace/${workspaceId}/invitations`, {
    method: "POST",
    body: JSON.stringify({ email, role }),
  });
}

export async function cancelInvitation(
  workspaceId: string,
  invitationId: string
): Promise<void> {
  await api(`/workspace/${workspaceId}/invitations/${invitationId}`, {
    method: "DELETE",
  });
}

export async function getWorkspaces(): Promise<WorkspaceListItem[]> {
  const data = await api<WorkspaceListItem[]>("/workspace");

  if (!Array.isArray(data)) {
    throw new Error("Invalid workspaces response");
  }

  return data;
}

export async function createWorkspace(
  name: string,
  icon: string,
): Promise<void> {
  await api("/workspace", {
    method: "POST",
    body: JSON.stringify({ name, icon }),
  });
}

export async function getInvitationPreview(
  token: string,
): Promise<InvitationPreview> {
  return api<InvitationPreview>(
    `/workspace/invitations/${token}/preview`
  );
}

export async function checkInvitationEligibility(
  token: string,
): Promise<boolean> {
  const response = await apiFetch(
    `${API_BASE_URL}/workspace/invitations/${token}/eligibility`,
    {
      credentials: "include",
    }
  );

  if (response.status === 403) {
    return false;
  }

  if (!response.ok) {
    throw new Error("Failed to verify invitation access.");
  }

  const data = await response.json();

  if (typeof data?.isRecipient !== "boolean") {
    throw new Error("Invalid eligibility response.");
  }

  return data.isRecipient;
}

export async function respondToInvitation(
  token: string,
  action: InvitationAction,
): Promise<InvitationActionResponse> {
  return api<InvitationActionResponse>(
    `/workspace/invitations/${token}/${action}`,
    {
      method: "POST",
    }
  );
}