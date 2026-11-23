import { Link } from "react-router-dom";
import { WorkspaceIconGraphic } from "./WorkspaceIcon";

type Workspace = {
  id: string;
  name: string;
  icon?: string | null;
  role: "ADMIN" | "EDITOR" | "VIEWER";

  membersCount: number;
  documentsCount: number;
  memberInitials: string[];
};

type workspaceProps = {
  workspace: Workspace;
};

export default function WorkspaceCard({ workspace }: workspaceProps) {
  const memberCount = workspace.membersCount;
  const documentCount = workspace.documentsCount;
  const memberInitials = Array.isArray(workspace.memberInitials)
    ? workspace.memberInitials
    : [];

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
      className="
        flex flex-col gap-3
        min-w-0 min-h-[185px] p-[18px] box-border
        bg-linear-to-br from-[#131A22] to-[#10161C]
        border border-[#26303D] rounded-[9px]
        text-[#F2F3F7] no-underline cursor-pointer
        transition-[border-color,box-shadow] duration-200 ease-[ease]
        hover:border-[#8057FF]
        hover:shadow-[0_4px_18px_rgba(0,0,0,0.2)]
        focus-visible:outline-2
        focus-visible:outline-[#A88AFF]
        focus-visible:outline-offset-[3px]
      "
      aria-label={`Open workspace ${workspace.name}`}
      state={{
        membersCount: memberCount,
        documentsCount: documentCount,
        memberInitials: memberInitials,
      }}
    >
      {/* workspace icon */}
      <div className=" bg-[#202733] flex size-[46px] items-center justify-center rounded-[9px]">
        <WorkspaceIconGraphic icon={workspace.icon} size={24} />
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
