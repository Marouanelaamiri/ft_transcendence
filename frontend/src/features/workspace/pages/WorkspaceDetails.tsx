import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";

import { useAuth } from "../../../context/AuthContext";
import { API_BASE_URL } from "../config/api";

import WorkspaceTabs, { type WorkspaceTab } from "../components/WorkspaceTabs";
import WorkspaceMembers from "../components/WorkspaceMembers";
import WorkspaceInvitations from "../components/WorkspaceInvitations";
import WorkspaceSettings from "../components/WorkspaceSettings";
import { WorkspaceIconGraphic } from "../components/WorkspaceIcon";
import WorkspaceDocuments from "../../documents/components/WorkspaceDocuments";

type Role = "ADMIN" | "EDITOR" | "VIEWER";

type Workspace = {
  id: string;
  name: string;
  icon?: string | null;
  membersCount: number;
  documentsCount: number;
  memberInitials: string[];
  createdAt: string;
  updatedAt: string;
};

type Member = {
  id: string;
  userId: string;
  role: Role;
  user: {
    id: string;
    email: string;
    avatarUrl?: string | null;
  };
};

type Invitation = {
  id: string;
  email: string;
  role: Role;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  token: string;
  expiresAt: string;
};

async function api<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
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

export default function WorkspaceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, accessToken } = useAuth();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("documents");
  const [error, setError] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("VIEWER");
  const [inviteMessage, setInviteMessage] = useState("");

  const currentUserId = user?.id;
  const currentUserRole = members.find(
    (member) => member.userId === currentUserId,
  )?.role;

  const isAdmin = currentUserRole === "ADMIN";

  const { setPageName, setSectionName } = useOutletContext<{
    setPageName: (name: string) => void;
    setSectionName: (tab: string) => void;
  }>();

  useEffect(() => {
    setPageName(workspace?.name || "Workspace");
    setSectionName(activeTab);
  }, [workspace?.name, activeTab, setPageName, setSectionName]);

  useEffect(() => {
    return () => {
      setPageName("");
      setSectionName("");
    };
  }, [setPageName, setSectionName]);

  const loadWorkspace = useCallback(async () => {
    if (!id || !accessToken) return;

    try {
      const data = await api<Workspace>(`/workspace/${id}`, accessToken);
      setWorkspace(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspace");
    }
  }, [id, accessToken]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (!id || !accessToken) return;

    let active = true;

    api<Member[]>(`/workspace/${id}/members`, accessToken)
      .then((data) => {
        if (active) setMembers(data);
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setMembers([]);
        }
      });

    return () => {
      active = false;
    };
  }, [id, accessToken]);

  useEffect(() => {
    if (!id || !accessToken || !isAdmin) {
      setInvitations([]);
      return;
    }

    let active = true;

    api<Invitation[]>(`/workspace/${id}/invitations`, accessToken)
      .then((data) => {
        if (active) setInvitations(data);
      })
      .catch((err) => {
        if (active) setInviteMessage(err.message);
      });

    return () => {
      active = false;
    };
  }, [id, accessToken, isAdmin]);

  async function changeRole(userId: string, role: Role) {
    if (!id || !accessToken) throw new Error("Not authenticated");

    await api(`/workspace/${id}/members/${userId}/role`, accessToken, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    });

    setMembers((current) =>
      current.map((member) =>
        member.userId === userId ? { ...member, role } : member,
      ),
    );
  }

  async function removeMember(userId: string) {
    if (!id || !accessToken) throw new Error("Not authenticated");

    await api(`/workspace/${id}/members/${userId}`, accessToken, {
      method: "DELETE",
    });

    setMembers((current) =>
      current.filter((member) => member.userId !== userId),
    );

    await loadWorkspace();
  }

  async function inviteMember() {
    if (!id || !accessToken) throw new Error("Not authenticated");

    setInviteMessage("");

    try {
      const invitation = await api<Invitation>(
        `/workspace/${id}/invitations`,
        accessToken,
        {
          method: "POST",
          body: JSON.stringify({
            email: inviteEmail.trim(),
            role: inviteRole,
          }),
        },
      );

      setInvitations((current) => [invitation, ...current]);
      setInviteEmail("");
      setInviteRole("VIEWER");
      setInviteMessage("Invitation created successfully!");
    } catch (err) {
      setInviteMessage(
        err instanceof Error ? err.message : "Failed to send invitation",
      );
      throw err;
    }
  }

  async function cancelInvitation(invitationId: string) {
    if (!id || !accessToken) throw new Error("Not authenticated");

    await api(`/workspace/${id}/invitations/${invitationId}`, accessToken, {
      method: "DELETE",
    });

    setInvitations((current) =>
      current.filter((invitation) => invitation.id !== invitationId),
    );
  }

  async function renameWorkspace(name: string) {
    if (!id || !accessToken) throw new Error("Not authenticated");

    const updated = await api<Workspace>(`/workspace/${id}`, accessToken, {
      method: "PATCH",
      body: JSON.stringify({ name: name.trim() }),
    });

    setWorkspace(updated);
    await loadWorkspace();
  }

  async function deleteWorkspace() {
    if (!id || !accessToken) throw new Error("Not authenticated");

    await api(`/workspace/${id}`, accessToken, {
      method: "DELETE",
    });

    navigate("/workspace");
  }

  const initials = workspace?.memberInitials?.slice(0, 3) ?? [];
  const remaining = Math.max(
    0,
    (workspace?.membersCount ?? 0) - initials.length,
  );

  return (
    <div className="w-full text-white">
      {error && (
        <p className="mb-4 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      {/* WORKSPACE HEADER */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#202936]">
            <WorkspaceIconGraphic icon={workspace?.icon} size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-semibold">
              {workspace?.name ?? "Loading workspace..."}
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              {workspace?.membersCount ?? members.length} members ·{" "}
              {workspace?.documentsCount ?? 0} documents
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* MEMBER AVATARS */}
          <div className="flex -space-x-2">
            {initials.map((initial, index) => (
              <span
                key={index}
                className="flex size-8 items-center justify-center rounded-full border-2 border-[#0D1117] bg-[#243B53] text-xs text-white"
              >
                {initial}
              </span>
            ))}

            {remaining > 0 && (
              <span className="flex size-8 items-center justify-center rounded-full border-2 border-[#0D1117] bg-[#243B53] text-xs">
                +{remaining}
              </span>
            )}
          </div>
        </div>
      </header>

      <WorkspaceTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === "documents" && id && (
        <WorkspaceDocuments
          workspaceId={id}
          role={currentUserRole}
          onDocumentsChange={() => void loadWorkspace()}
        />
      )}

      {activeTab === "members" && currentUserId && (
        <WorkspaceMembers
          members={members}
          currentUserId={currentUserId}
          currentUserRole={currentUserRole}
          onInvite={() => setActiveTab("invitations")}
          onRoleChange={changeRole}
          onRemove={removeMember}
        />
      )}

      {activeTab === "invitations" && (
        <WorkspaceInvitations
          pendingInvitations={invitations}
          inviteEmail={inviteEmail}
          inviteRole={inviteRole}
          inviteMessage={inviteMessage}
          currentUserRole={currentUserRole}
          onEmailChange={setInviteEmail}
          onRoleChange={setInviteRole}
          onInvite={inviteMember}
          onCancel={cancelInvitation}
        />
      )}

      {activeTab === "settings" && (
        <WorkspaceSettings
          workspace={workspace}
          currentUserRole={currentUserRole}
          onRename={renameWorkspace}
          onDelete={deleteWorkspace}
        />
      )}
    </div>
  );
}
