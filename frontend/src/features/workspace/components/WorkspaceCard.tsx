import { Link } from "react-router-dom";
import { WorkspaceIconGraphic } from "./WorkspaceIcon";
import { AlertTriangle, Lock } from "lucide-react";
import { WorkspaceListItem } from "../types/workspaces.types";


type workspaceProps = {
  workspace: WorkspaceListItem;
};

export default function WorkspaceCard({ workspace }: workspaceProps) {
  const memberCount = workspace.membersCount;
  const documentCount = workspace.documentsCount;
  const memberInitials = Array.isArray(workspace.memberInitials)
    ? workspace.memberInitials
    : [];
  const isSuspended = workspace.status === "SUSPENDED";

  const avatarColors = [
    "bg-[#314E61] text-[#BDEAFF]",
    "bg-[#514056] text-[#F5D5EE]",
    "bg-[#435248] text-[#D4F3DF]",
  ];

  const roleColors = {
    ADMIN: "bg-[#30265C] text-[#C6B2FF]",
    EDITOR: "bg-[#19392E] text-[#8CDDB5]",
    VIEWER: "bg-[#202936] text-[#C1CADB]",
  };

  const visibleMembers = memberInitials.slice(0, Math.min(memberCount, 3));
  const remaingMembers = Math.max(0, memberCount - visibleMembers.length);

  return (
    <Link
      to={`/workspace/${workspace.id}`}
      onClick={(e) => {
        if (isSuspended) {
          e.preventDefault();
        }
      }}
      aria-disabled={isSuspended}
      className={`
  flex flex-col gap-3
  min-w-0 min-h-[185px] p-[18px]
  bg-[#151C24]
  border border-[#26303D] rounded-[9px]
  text-[#F2F3F7]
  ${
    isSuspended
      ? "cursor-not-allowed opacity-70"
      : "cursor-pointer hover:border-[#8057FF]"
  }
`}
      aria-label={`Open workspace ${workspace.name}`}
      state={{
        membersCount: memberCount,
        documentsCount: documentCount,
        memberInitials: memberInitials,
      }}
    >
      {/* workspace icon */}

      <div className="flex items-center justify-between">
        <div className=" bg-[#202733] flex size-[46px] items-center justify-center rounded-[9px]">
          <WorkspaceIconGraphic icon={workspace.icon} size={24} />
        </div>
        <div className="flex flex-col items-center gap-2">
          <div>
            {workspace.isUnmanaged && (
              <span
                className="inline-flex items-center gap-1 rounded-md
        bg-[#FBBF24]/10 px-2 py-1 text-xs font-medium text-[#FBBF24]"
                title="This workspace has no active administrator"
              >
                <AlertTriangle size={13} />
                Unmanaged
              </span>
            )}
          </div>
          <div>
            {isSuspended && (
              <span
                className="inline-flex items-center gap-1 rounded-md
        bg-[#FCA5A5]/10 px-2 py-1 text-xs font-medium text-[#FCA5A5]"
                title="This workspace has beed suspended"
              >
                <Lock size={13} />
                Suspended
              </span>
            )}
          </div>
        </div>
      </div>

      {/* workspace name */}
      <h3
        className=" min-w-0 break-all text-[17px] font-semibold leading-6 text-[#F4F4F9]"
        title={workspace.name}
      >
        {workspace.name}
      </h3>

      {/* member and document count */}
      {/*flex items-center gap-2 text-[13px] text-[#ABB7C9] */}
      <p className="flex items-center text-[13px] text-[#ABB7C9] gap-2">
        {memberCount} members
        <span className="text-[#8695AC]"> . </span>
        {documentCount} documents
      </p>

      {/* member avatars and user role */}
      <div className="mt-auto flex items-center justify-between gap-3">
        <div
          className="flex items-center w-fit"
          aria-label={`${memberCount} workspace members`}
        >
          {visibleMembers.map((initials, index) => (
            <span
              key={index}
              className={`
                inline-flex size-[30px] shrink-0
                items-center justify-center
                rounded-full border-2 border-[#121A23]
                text-[10px] font-semibold leading-none
                [&:not(:first-child)]:-ml-[7px]
                ${avatarColors[index]}
              `}
            >
              {initials}
            </span>
          ))}
          {remaingMembers > 0 && (
            <span
              className="
              -ml-[7px] inline-flex size-[30px] shrink-0
              items-center justify-center rounded-full
              border-2 border-[#121A23]
              bg-[#303A49] text-[#D6DFED]
              text-[10px] font-semibold leading-none
            "
            >
              +{remaingMembers}
            </span>
          )}
        </div>
        <span
          className={`
              px-[9px] py-1 rounded-[5px] text-[11px] font-semibold
              ${roleColors[workspace.role]}
            `}
        >
          {workspace.role}
        </span>
      </div>
    </Link>
  );
}
