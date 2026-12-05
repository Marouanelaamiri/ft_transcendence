import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";

import { useAuth } from "../../../context/AuthContext";

import { API_BASE_URL } from "../config/api";
import defaultAvatar from "../../../assets/default-avatar.png";

import WorkspaceTabs, { type WorkspaceTab } from "../components/WorkspaceTabs";
import WorkspaceMembers from "../components/WorkspaceMembers";
import WorkspaceInvitations from "../components/WorkspaceInvitations";
import WorkspaceSettings from "../components/WorkspaceSettings";
import { WorkspaceIconGraphic } from "../components/WorkspaceIcon";
import WorkspaceDocuments from "../../documents/components/WorkspaceDocuments";
import type {
  Role,
  Workspace,
  Member,
  Invitation,
} from "../types/workspaces.types";

import {
  getWorkspace,
  getMembers,
  getInvitations,
  changeMemberRole,
  removeMember,
  inviteMember,
  cancelInvitation,
  renameWorkspace,
  deleteWorkspace,
} from "../services/workspaceServices";
import { ArrowLeft, CircleAlert } from "lucide-react";

export default function WorkspaceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
 
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("documents");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);


  /// invitations states 
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("VIEWER");
  const [inviteMessage, setInviteMessage] = useState<{
    text: string;
    type: "success" | "warning" | "error";
  } | null>(null);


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
    if (!id) return;

    try {
      const data = await getWorkspace(id);
      setWorkspace(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspace");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setIsLoading(true);
    setWorkspace(null);
    void loadWorkspace();
  }, [loadWorkspace]);

  async function refreshPermissions() {
    if (!id) return;
    try {
      const updatedWorkspace = await getWorkspace(id);
      const updatedMembers = await getMembers(id);

      setWorkspace(updatedWorkspace);
      setMembers(updatedMembers);
      setError("");
    } catch (err) {
      setWorkspace(null);
      setMembers([]);
      setInvitations([]);

      setError("Unabled to verify workspace access.");
    }
  }

useEffect(() => {
  if (!id || workspace?.id !== id) {
    setMembers([]);
    return;
  }

  let active = true;
  let isFetching = false;

  async function refreshMembers() {
    if (!id || isFetching) return;

    isFetching = true;

    try {
      const data = await getMembers(id);

      if (active) {
        setMembers(data);
      }
    } catch (error) {
      if (active) {
        setMembers([]);
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load members",
        );
      }
    } finally {
      isFetching = false;
    }
  }

  void refreshMembers();

  const interval = setInterval(refreshMembers, 3000);

  return () => {
    active = false;
    clearInterval(interval);
  };
}, [id, workspace?.id]);

  useEffect(() => {
    if (!id || workspace?.id !== id || !isAdmin) {
      setInvitations([]);
      return;
    }

    if (activeTab !== "invitations") return;

    let active = true;
    let isFetching = false;

    async function refreshInvitations(){
      if (!id || isFetching) return;
      isFetching = true;

      try {
        const data = await getInvitations(id);
        if (active){
          setInvitations(data);
        }
      }catch(error){
        if (active){
          setInvitations([]);
          setInviteMessage({
            text: "Failed to load invitations",
            type: "error",
          })
        }
      }finally{
        isFetching = false;
      }
    }

 void refreshInvitations();
 const interval = setInterval(refreshInvitations, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [id, workspace?.id, isAdmin, activeTab]);

  async function handleChangeRole(userId: string, role: Role) {
    if (!id) throw new Error("Workspace ID is missing");

    try {
      await changeMemberRole(id, userId, role);

      setMembers((current) =>
        current.map((member) =>
          member.userId === userId ? { ...member, role } : member,
        ),
      );
    } catch (error) {
      await refreshPermissions();
      throw error;
    }
  }

  async function handleRemoveMember(userId: string) {
    if (!id) throw new Error("Workspace ID is missing");

    try {
      await removeMember(id, userId);
      setMembers((current) =>
        current.filter((member) => member.userId !== userId),
      );
      await loadWorkspace();
    } catch (error) {
      await refreshPermissions();
      throw error;
    }
  }
  async function handleInviteMember() {
    if (!id) throw new Error("Workspace ID is missing");

    setInviteMessage(null);

    try {
      const invitation = await inviteMember(id, inviteEmail.trim(), inviteRole);

      setInvitations((current) => [invitation, ...current]);
      setInviteEmail("");
      setInviteRole("VIEWER");
      setInviteMessage({
        text: invitation.emailSent
          ? "Invitation sent successfully"
          : "Invitation created, but email could not be sent. please copy the invitation link.",

        type: invitation.emailSent ? "success" : "warning",
      });
    } catch (err) {
      await refreshPermissions();
      setInviteMessage({
        text: err instanceof Error ? err.message : "Failed to send invitation",
        type: "error",
      });
      throw err;
    }
  }

  async function handleCancelInvitation(invitationId: string) {
    if (!id) throw new Error("Workspace ID is missing");

    await cancelInvitation(id, invitationId);

    setInvitations((current) =>
      current.filter((invitation) => invitation.id !== invitationId),
    );
  }

  async function handleRenameWorkspace(name: string) {
    if (!id) throw new Error("Workspace ID is missing");

    try {
      await renameWorkspace(id, name.trim());
      /// malaamir works ....
      // Refresh the workspace name in any open editor tabs.
      const channel = new BroadcastChannel("docflow:workspace-renamed");
      channel.postMessage({ workspaceId: id });
      channel.close();

      ///[end]
      await loadWorkspace();
    } catch (error) {
      await refreshPermissions();
      throw error;
    }
  }
  async function handleDeleteWorkspace() {
    if (!id) throw new Error("Workspace ID is missing");

    try {
      await deleteWorkspace(id);
      navigate("/workspace");
    } catch (error) {
      await refreshPermissions();
      throw error;
    }
  }

  if (isLoading || (!error && workspace?.id !== id)) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-[#8B95A7]">Loading...</p>
      </div>
    );
  }

  // if (error || !workspace || workspace.id !== id) {
  //   return (
  //     <div
  //       className="flex min-h-[400px] flex-col
  //     items-center justify-center gap-4 text-center"
  //     >
  //       <div
  //         className="flex size-20 items-center justify-center
  //       rounded-full bg-[#FCA5A5]/10"
  //       >
  //         <CircleAlert size={36} className="text-[#FCA5A5]" />
  //       </div>

  //       <h1 className="text-2xl font-semibold text-[#C8D1E1]">
  //         Workspace unavailable
  //       </h1>

  //       <p className="text-sm text-[#8B95A7]">
  //         {error || "Unable to access this workspace."}
  //       </p>

  //       <button
  //         type="button"
  //         onClick={() => navigate("/workspace")}
  //         className="flex items-center gap-2 rounded-xl
  //         border border-[#29313D] px-4 py-3 text-sm
  //         text-[#C8D1E1] hover:bg-[#151C24] cursor-pointer"
  //       >
  //         <ArrowLeft size={18} />
  //         Back to workspaces
  //       </button>
  //     </div>
  //   );
  // }

  const memberAvatars = Array.isArray(workspace!.memberAvatars)
    ? workspace!.memberAvatars
    : [];

  const visibleMembers = memberAvatars.slice(0, 3);
  const remaining = Math.max(
    0,
    (workspace?.membersCount ?? 0) - visibleMembers!.length,
  );

  return (
    <div className="w-full text-white">
      {/* WORKSPACE HEADER */}
      <header className="mb-6 flex min-w-0 w-full flex-wrap items-center justify-between gap-4">
        <div className="flex w-full min-w-0 flex-1 items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#202936]">
            <WorkspaceIconGraphic icon={workspace?.icon} size={30} />
          </div>

          <div className="min-w-0 flex-1">
            <h1
              className="truncate text-2xl font-semibold"
              title={workspace?.name}
            >
              {workspace?.name ?? "Loading workspace..."}
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              {workspace?.membersCount ?? members.length} members ·{" "}
              {workspace?.documentsCount ?? 0} documents
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {/* MEMBER AVATARS */}
          <div className="flex shrink-0 -space-x-2">
            {visibleMembers.map((member) => (
              <img
                key={member.id}
                src={
                  member.avatarUrl
                    ? `${API_BASE_URL}/uploads/avatars/${member.avatarUrl}`
                    : defaultAvatar
                }
                alt={member.name}
                title={member.name}
                className="size-[30px] shrink-0
                        rounded-full border-2 border-[#121A23]
                        object-cover
                        [&:not(:first-child)]:-ml-[7px]
                        "
              />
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
          onRoleChange={handleChangeRole}
          onRemove={handleRemoveMember}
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
          onInvite={handleInviteMember}
          onCancel={handleCancelInvitation}
        />
      )}

      {activeTab === "settings" && (
        <WorkspaceSettings
          workspace={workspace}
          currentUserRole={currentUserRole}
          onRename={handleRenameWorkspace}
          onDelete={handleDeleteWorkspace}
        />
      )}
    </div>
  );
}
