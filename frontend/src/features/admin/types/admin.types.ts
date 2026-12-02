export type GlobalRole = "SUPER_ADMIN" | "USER";
export type UserStatus = "ACTIVE" | "BANNED" | "DELETED";
export type WorkspaceRole = "ADMIN" | "EDITOR" | "VIEWER";
export type WorkspaceStatus = "ACTIVE" | "SUSPENDED";
export type AdminTab =
    | "overview"
    | "users"
    | "workspaces"
    | "audit-logs";

export type AdminUser = {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    emailVerified: boolean;
    globalRole: GlobalRole;
    status: UserStatus;
    banReason: string | null;
    bannedAt: string | null;
    deletedAt: string | null;
};

export type AdminWorkspace = {
  id: string;
  name: string;
  icon: string;
  status: WorkspaceStatus;
  suspensionReason: string | null;
  suspendedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isUnmanaged: boolean;
  _count: {
    memberships: number;
    documents: number;
  };
};
export type AdminMembership = {
  id: string;
  role: WorkspaceRole;
  createAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    status: UserStatus;
  };
};

export type AdminWorkspaceDetails = AdminWorkspace & {
  memberships: AdminMembership[];
};

export type AdminAction =
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_DELETED"
  | "USER_BANNED"
  | "USER_UNBANNED"
  | "WORKSPACE_SUSPENDED"
  | "WORKSPACE_RESTORED"
  | "WORKSPACE_DELETED"
  | "MEMBER_ROLE_UPDATED";

export type AdminTargetType = "USER" | "WORKSPACE";
export type adminAuditLog = {
  id: string;
  action: AdminAction;
  targetType: AdminTargetType;
  targetId: string;
  targetName: string;
  reason: string | null;
  createAt: string;
  admin: {
    id: string;
    name: string;
    email: string;
  };
};
