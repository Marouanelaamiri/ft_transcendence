import { inviteMember } from "../services/workspaceServices";

export type Role = "ADMIN" | "EDITOR" | "VIEWER";

export type WorkspaceStatus = "ACTIVE" | "SUSPENDED";

export type memberAvatars = {
  id: string;
  name: string; 
  avatarUrl: string | null;
}

export type Workspace = {
  id: string;
  name: string;
  icon?: string | null;
  membersCount: number;
  documentsCount: number;
  memberAvatars: memberAvatars[];
  createdAt: string;
  updatedAt: string;
  isUnmanaged: boolean;
  status: WorkspaceStatus;
  suspensionReason: string | null;
  suspendedAt: string | null;
};

export type WorkspaceListItem = Workspace & {
  role: Role;
};

export type Member = {
  id: string;
  userId: string;
  role: Role;
  user: {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string | null;
    status: "ACTIVE" | "BANNED" | "DELETED";
  };
};

export type Invitation = {
  id: string;
  email: string;
  role: Role;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  token: string;
  expiresAt: string;
};

export type InvitationResponse = Invitation & { emailSent: boolean};

export type InvitationPreview = {
  workspaceName: string;
  role: Role;
  expiresAt: string;
};

export type InvitationEligibility = {
  isRecipient: boolean;
};

export type InvitationAction = "accept" | "decline";

export type InvitationActionResponse = {
  membership?: {
    workspaceId: string;
  };
};
