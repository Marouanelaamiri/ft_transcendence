import { useNavigate, useParams, Link, useLocation } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";

import { ArrowLeft, UserRoundPlus, Settings } from "lucide-react";
import "./WorkspaceDetails.css";
import WorkspaceTabs, { WorkspaceTab } from "../components/WorkspaceTabs";
// import WorkspaceOverview from "../components/WorkspaceOverview";
import WorkspaceMembers from "../components/WorkspaceMembers";
import WorkspaceInvitations from "../components/WorkspaceInvitations";
import WorkspaceSettings from "../components/WorkspaceSettings";

import DashboardLayout from "../components/DashboardLayout";
import { WorkspaceIconGraphic } from "../components/WorkspaceIcon";

// import { CURRENT_USER_ID } from "../config/currentUser";
import { API_BASE_URL } from "../config/api";
import WorkspaceDocuments from "../../documents/components/WorkspaceDocuments";

// aykssim : tp pass the accessToken
import { useAuth } from "../../../context/AuthContext";

type workspace = {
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
  role: "ADMIN" | "EDITOR" | "VIEWER";
  userId: string;
  orgId: string;
  user: {
    id: string;
    email: string;
    avatarUrl: string;
  };
};

type invitations = {
  id: string;
  email: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  token: string;
  expiresAt: string;
  createdAt: string;
  orgId: string;
};

type WorkspaceDetailsState = {
	membersCount: number;
	documentsCount: number;
	memberInitials: string[];
}


export default function WorkspaceDetails() {
  const { id } = useParams();

  const location = useLocation();
  const cardData = location.state as WorkspaceDetailsState | null;

  const [workspace, setWorkspaces] = useState<workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"ADMIN" | "EDITOR" | "VIEWER">(
    "VIEWER",
  );
  const [inviteMessage, setInviteMessage] = useState("");
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [pendingInvitations, setPendingInvitations] = useState<invitations[]>(
    [],
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("documents");
  const navigate = useNavigate();

  const [inviteLink, setInviteLink] = useState("");

  const membersCount = workspace?.membersCount ?? cardData?.membersCount ?? members.length;
  const documentsCount = workspace?.documentsCount ?? cardData?.documentsCount;
  const memberInitials = workspace?.memberInitials ?? cardData?.memberInitials ?? [];
	console.log("Members:", membersCount);
	console.log("Documents:", documentsCount);
	console.log("Initials:", memberInitials);

  // const currentUserId = CURRENT_USER_ID;

  //[start] aykassim : include the user && accessToken from the context
  const { user, accessToken } = useAuth();
  const currentUserId = user?.id;
  // [END]

  const currentMember = members.find(
    (member: any) => member.userId === currentUserId,
  );

  const currentUserRole = currentMember?.role;

  const visibleHeaderInitials = memberInitials.slice(0, 3);
  const remainingHeaderMembers = Math.max(
    0,
	membersCount - visibleHeaderInitials.length
  );

  console.log("current user role: ", currentUserRole);


  const refreshWorkspace = useCallback(async () => {
    //[START] aykassim change this
    // if (!id) return;
    //to
	if (!id || !accessToken) return;
    try{
		const response = await fetch(`${API_BASE_URL}/workspace/${id}`, {
		// ADD this
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			// cache: "no-store", // Disable caching to ensure fresh data
		///////////////////
		});
		if (!response.ok) {
			throw new Error("Failed to load workspace");
		}
		const data = await response.json();
		console.log("WORKSPACE DETAILS API check....:", data);
		setWorkspaces(data);
	}catch(error){
		console.error("Failed to refresh workspace:", error);
	}
  }, [id, accessToken]);

  useEffect(() => {
	console.log("WorkspaceDetails mounted: refreshing workspace");
	void refreshWorkspace();
  }, [refreshWorkspace]);

  useEffect(() => {
    //[START] aykassim change this
    // if (!id) return;
    //to
    if (!id || !accessToken) return;

    fetch(
      `${API_BASE_URL}/workspace/${id}/members`,
      // ADD this
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      ///////////////////
    )
      // [END]
      .then(async (response) => {
        const data = await response.json();

        // Reject API errors before updating the members array.
        if (!response.ok) {
          throw new Error(data.message || "Failed to load members");
        }

        // Members must be an array before using find, slice or map.
        if (!Array.isArray(data)) {
          throw new Error("Invalid members response");
        }

        return data;
      })
      .then((data) => {
        console.log("members from api:", data);
        setMembers(data);
      })
      .catch((error) => {
        console.error("failed to load memebers:", error);
        setMembers([]);
      });
  }, [id, accessToken]);

  useEffect(() => {
    //[START] aykassim change this
    // if (!id || currentUserRole !== "ADMIN") return;
    //to
    if (!id || !accessToken || currentUserRole !== "ADMIN") return;
    fetch(`${API_BASE_URL}/workspace/${id}/invitations`, {
      // ADD this
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      ///////////////////
    })
      //[END]
      .then((response) => response.json())
      .then((data) => {
        console.log("Pending invitations: ", data);
        setPendingInvitations(data);
      })
      .catch((error) => {
        console.error("failed to load pending invitations:", error);
      });
  }, [id, currentUserRole, accessToken]);

  async function handleRoleChange(
    userId: string,
    role: "ADMIN" | "EDITOR" | "VIEWER",
  ) {
    //[START] aykassim change this
    // if (!id) return;
    //to
    if (!id || !accessToken) return;
    const response = await fetch(
      `${API_BASE_URL}/workspace/${id}/members/${userId}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          //Add this line
          Authorization: `Bearer ${accessToken}`,
          /////////
        },
        body: JSON.stringify({ role }),
      },
    );

    const updateMember = await response.json();
    console.log("updated member:", updateMember);

    if (response.ok) {
      setMembers((currentMembers) =>
        currentMembers.map((member) =>
          member.userId === userId
            ? {
                ...member,
                role: updateMember.role,
              }
            : member,
        ),
      );
    }
  }

  async function handleRemoveMember(userId: string) {
    if (!id || !accessToken) {
      throw new Error("Workspace not found");
    }

    const response = await fetch(
      `${API_BASE_URL}/workspace/${id}/members/${userId}`,
      {
        method: "DELETE",
        //// Add this line
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        ////////////////
      },
    );

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Failed to remove member.",
      );
    }

    setMembers((currentMembers) =>
      currentMembers.filter((member) => member.userId !== userId),
    );
	await refreshWorkspace();
  }

  async function handleInviteMember() {
    if (!id || !inviteEmail || !accessToken) return;

    const response = await fetch(
      `${API_BASE_URL}/workspace/${id}/invitations`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          //Add this line
          Authorization: `Bearer ${accessToken}`,
          ////////////////////
        },
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole,
        }),
      },
    );
    const data = await response.json();
    console.log("invitation reponse:", data);

    if (response.ok) {
      setInviteMessage("invitation sent successfully");
      const link = `${window.location.origin}/workspace/invitations/${data.token}/accept`;
      setInviteLink(link);

      setPendingInvitations((currentInvitations) => [
        data,
        ...currentInvitations,
      ]);

      setInviteEmail("");
      setInviteRole("VIEWER");
    } else {
      setInviteMessage(data.message || "failed to send invitation");
    }
  }

  async function handleUpdateWorkspace(name: string) {
    if (!id || !accessToken) throw new Error("Workspace not found");

    const response = await fetch(`${API_BASE_URL}/workspace/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        //Add this line
        Authorization: `Bearer ${accessToken}`,
        ////////////////////
      },
      body: JSON.stringify({
        name: name.trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Failed to rename workspace..",
      );
    }
    setWorkspaces(data);
    await refreshWorkspace();
  }

  async function handleDeleteWorkspace() {
    if (!id || !accessToken) return;

    const response = await fetch(`${API_BASE_URL}/workspace/${id}`, {
      method: "DELETE",
      //add this
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      ///////////
    });
    const data = await response.json();

    console.log("delete workspace response: ", data);
    if (response.ok) {
      navigate("/workspace");
    }
  }

  async function handleCancelInvitation(invitationId: string) {
    if (!id || !accessToken) return;

    const response = await fetch(
      `${API_BASE_URL}/workspace/${id}/invitations/${invitationId}`,
      {
        method: "DELETE",
        /// add this
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        /////
      },
    );

    const data = await response.json();
    console.log("cancel invitation response:", data);

    if (response.ok) {
      setPendingInvitations((currentInvitations) =>
        currentInvitations.filter(
          (invitation) => invitation.id !== invitationId,
        ),
      );
    }
  }

  function getTimeRemaining(expiresAt: string) {
    const expires = new Date(expiresAt).getTime();
    const now = Date.now();

    const difference = expires - now;

    if (difference <= 0) {
      return "Expired";
    }

    const hours = Math.floor(difference / (1000 * 60 * 60));

    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));

    return `${hours}h${minutes}m remaining`;
  }

  return (
    <DashboardLayout>
      <div className="workspace-details-page">
        <Link to="/workspace" className="df-details-back">
          <ArrowLeft size={17} />
          Back to Workspaces
        </Link>

        {/* Workspace header */}
        <header className="df-details-hero">
          {/* workspace info */}
          <div className="df-details-identity">
            <div className="df-details-workspace-icon">
              <WorkspaceIconGraphic icon={workspace?.icon} size={30} />
            </div>

            <div className="df-details-identity-text">
              <h1>{workspace?.name ?? "Loading workspace..."}</h1>
              <p>
                {membersCount} members
				<span> . </span>
				{documentsCount ?? "—"} documents
              </p>
            </div>
          </div>

          {/* right members and buttons */}
          <div className="df-details-actions">
            <div className="df-details-avatar-stack">
              {visibleHeaderInitials.map((initials, index) => (
                <span
                  key={`${initials}-${index}`}
                  className={`df-details-avatar df-details-avatar-${index + 1}`}
                >
                  {initials}
                </span>
              ))}

              {remainingHeaderMembers > 0 && (
                <span className="df-details-avatar df-details-avatar-more">
                  +{remainingHeaderMembers}
                </span>
              )}
            </div>
            {currentUserRole === "ADMIN" && (
              <>
                <button
                  type="button"
                  className="df-details-invite-button"
                  // onClick={() => document.getElementById('workspace-invite-section')?.scrollIntoView({ behavior: 'smooth' })}
                  onClick={() => setActiveTab("invitations")}
                >
                  <UserRoundPlus size={17} />
                  Invite
                </button>

                <button
                  type="button"
                  className="df-details-settings-button"
                  aria-label="Workspace settings"
                  // onClick={()=> document.getElementById('workspace-settings-section')?.scrollIntoView({ behavior: 'smooth' })}
                  onClick={() => setActiveTab("settings")}
                >
                  <Settings size={19} />
                </button>
              </>
            )}
          </div>
        </header>
        {/* WORKSPACE TABS */}
        <WorkspaceTabs activeTab={activeTab} onTabChange={setActiveTab} />

        {/* OVERVIEW TAB */}
        {/* {activeTab === "overview" && ( */}
        {/* ///   <WorkspaceOverview */}
        {/* ///     // documentCount={0}  Placeholder for document count */}
        {/* ///     memberCount={members.length} */}
        {/* ///     role={currentUserRole} */}
        {/* ///     onOpenDocuments={() => setActiveTab("documents")} */}
        {/* ///   /> */}
        {/* /// )} */}
        {/* DOCUMENTS TAB(shaco) */}
        {activeTab === "documents" && id && (
          <WorkspaceDocuments
		   	workspaceId={id}
			role={currentUserRole}
			onDocumentsChange={()=> void refreshWorkspace()}
			/>
        )}
        {activeTab === "members" && currentUserId && (
          <WorkspaceMembers
            members={members}
            currentUserId={currentUserId}
            currentUserRole={currentUserRole}
            onInvite={() => setActiveTab("invitations")}
            onRoleChange={handleRoleChange}
            onRemove={handleRemoveMember}
          />
        )}
        {activeTab === "invitations" && (
          <WorkspaceInvitations
            pendingInvitations={pendingInvitations}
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
            onRename={handleUpdateWorkspace}
            onDelete={handleDeleteWorkspace}
          />
        )}
        <div
          className="workspace-details-legacy"
          style={{
            display:
              //   activeTab === "overview" ||
              activeTab === "documents" ||
              activeTab === "members" ||
              activeTab === "invitations" ||
              activeTab === "settings"
                ? "none"
                : undefined,
          }}
        >
          {!workspace ? (
            <p style={{ color: "white" }}> Loading workspace...</p>
          ) : (
            <div>
              <h2 style={{ color: "white" }}> {workspace.name} </h2>

              <p style={{ color: "#aaa" }}> Workspace ID: {workspace.id}</p>

              {currentUserRole === "ADMIN" && (
                <div style={{ marginTop: "16px" }}>
                  <input
                    type="text"
                    placeholder="New workspace name"
                    value={newWorkspaceName}
                    onChange={(event) =>
                      setNewWorkspaceName(event.target.value)
                    }
                  />

                  <button
                    onClick={() => void handleUpdateWorkspace(newWorkspaceName)}
                    style={{ marginLeft: "8px" }}
                  >
                    Rename Workspace
                  </button>

                  <button
                    onClick={handleDeleteWorkspace}
                    style={{ marginTop: "12px" }}
                  >
                    Delete Workspace
                  </button>
                </div>
              )}
            </div>
          )}
          {currentUserRole === "ADMIN" && (
            <div
              style={{
                marginTop: "24px",
                padding: "16px",
                border: "1px solid #444",
                backgroundColor: "#242424",
              }}
            >
              <h2 style={{ color: "white" }}>Invite Member</h2>

              <input
                type="email"
                placeholder="Member email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                style={{
                  padding: "8px",
                  marginRight: "10px",
                }}
              />

              <select
                value={inviteRole}
                onChange={(event: any) =>
                  setInviteRole(
                    event.target.value as "ADMIN" | "EDITOR" | "VIEWER",
                  )
                }
              >
                <option value="ADMIN">ADMIN</option>
                <option value="EDITOR">EDITOR</option>
                <option value="VIEWER">VIEWER</option>
              </select>

              <button onClick={handleInviteMember}>Invite</button>
              {inviteMessage && (
                <p style={{ color: "white", marginTop: "10px" }}>
                  {inviteMessage}
                </p>
              )}

              {inviteLink && (
                <div style={{ marginTop: "10px" }}>
                  <p style={{ color: "white" }}> Invitation link</p>
                  <p style={{ color: "#aaa" }}>{inviteLink}</p>

                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(inviteLink);
                      setCopyMessage("Copied");

                      setTimeout(() => {
                        setCopyMessage("");
                      }, 2000);
                    }}
                  >
                    copy invitation link
                  </button>

                  {copyMessage && (
                    <p style={{ color: "white", marginTop: "8px" }}>
                      {copyMessage}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <h2 style={{ color: "white" }}>Members</h2>
          <div>
            {members.map((member) => (
              <div
                key={member.id}
                style={{
                  border: "1px solid #444",
                  borderRadius: "10px",
                  padding: "12px",
                  marginTop: "10px",
                  backgroundColor: "#242424",
                }}
              >
                <p style={{ color: "white", margin: 0 }}>{member.user.email}</p>

                {currentUserRole !== "ADMIN" && (
                  <p style={{ color: "#aaa" }}> Role: {member.role} </p>
                )}

                {currentUserRole === "ADMIN" && (
                  <>
                    <label style={{ color: "#aaa" }}>
                      Role:{" "}
                      <select
                        value={member.role}
                        onChange={(event) =>
                          handleRoleChange(
                            member.userId,
                            event.target.value as "ADMIN" | "EDITOR" | "VIEWER",
                          )
                        }
                        style={{
                          padding: "6px",
                          marginLeft: "8px",
                        }}
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="EDITOR">EDITOR</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                    </label>

                    <button
                      onClick={() => handleRemoveMember(member.userId)}
                      style={{
                        marginTop: "10px",
                        padding: "6px 10px",
                        cursor: "pointer",
                      }}
                    >
                      Remove Member
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>

          {currentUserRole === "ADMIN" && (
            <div style={{ marginTop: "24px" }}>
              <h2 style={{ color: "white" }}>Pending invitations</h2>
              {pendingInvitations.length === 0 ? (
                <p style={{ color: "#aaa" }}>No pending invitaions</p>
              ) : (
                pendingInvitations.map((invitation) => (
                  <div
                    key={invitation.id}
                    style={{
                      border: "1px solid #444",
                      borderRadius: "10px",
                      padding: "12px",
                      marginTop: "10px",
                      backgroundColor: "#242424",
                    }}
                  >
                    <p style={{ color: "white" }}>{invitation.email}</p>
                    <p style={{ color: "white" }}>{invitation.role}</p>
                    <p style={{ color: "#aaa" }}>
                      Expires: {new Date(invitation.expiresAt).toLocaleString()}
                    </p>
                    <p style={{ color: "#aaa" }}>
                      {getTimeRemaining(invitation.expiresAt)}
                    </p>

                    <button
                      onClick={async () => {
                        const link = `${window.location.origin}/workspace/invitations/${invitation.token}/accept`;
                        await navigator.clipboard.writeText(link);
                      }}
                    >
                      copy invitaion link
                    </button>

                    <button
                      onClick={() => handleCancelInvitation(invitation.id)}
                      style={{ marginLeft: "8px" }}
                    >
                      cancel Invitation
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
