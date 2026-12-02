import { useRef, useState } from "react";
import { Ban, Search, UserRoundPlus } from "lucide-react";
import type { Role, Member } from "../types/workspaces.types";
import { API_BASE_URL } from "../config/api";
import defaultAvatar from "../../../assets/default-avatar.png";

type WorkspaceMembersProps = {
  members: Member[];
  currentUserId: string | undefined;
  currentUserRole?: Role;
  onInvite: () => void;
  onRoleChange: (userId: string, role: Role) => Promise<void>;
  onRemove: (userId: string) => Promise<void>;
};

export default function WorkspaceMembers({
  members,
  currentUserId,
  currentUserRole,
  onInvite,
  onRoleChange,
  onRemove,
}: WorkspaceMembersProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const removeDialogRef = useRef<HTMLDialogElement>(null);

  function openRemoveDialog(member: Member) {
    setMemberToRemove(member);
    setRemoveError("");
    removeDialogRef.current?.showModal();
  }

  function closeRemoveDialog() {
    if (isRemoving) return;

    removeDialogRef.current?.close();
    setMemberToRemove(null);
  }

  async function handleRemoveMember() {
    if (!memberToRemove || isRemoving) return;

    setIsRemoving(true);
    setRemoveError("");

    try {
      await onRemove(memberToRemove.userId);
      closeRemoveDialog();
    } catch (error) {
      setRemoveError(
        error instanceof Error ? error.message : "Failed to remove member.",
      );
    } finally {
      setIsRemoving(false);
    }
  }

  const isAdmin = currentUserRole === "ADMIN";
  const activeAdminsCount = members.filter(
    (member) => member.role === "ADMIN" && member.user.status === "ACTIVE",
  ).length;
  const filteredMembers = members.filter((member) =>
    member.user.email.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <section className="mx-auto w-full max-w-[1360px]">
      {/* PAGE HEADER */}
      <div className="mb-6 flex items-center justify-between gap-4 max-[600px]:flex-col max-[600px]:items-start">
        <div>
          <h2 className="mb-2 text-xl font-semibold">
            Members{" "}
            <span className="text-sm font-normal text-[#ABB7C9]">
              {members.length}
            </span>
          </h2>

          <p className="text-[13px] text-[#ABB7C9]">
            The people who make this workspace work.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg border border-[#7649FF] bg-linear-to-br from-[#8050FF] to-[#5932FF] px-4 py-3 text-[13px] font-semibold text-white"
            onClick={onInvite}
          >
            <UserRoundPlus size={18} />
            Invite Member
          </button>
        )}
      </div>

      {/* SEARCH BAR */}
      <label className="mb-5 flex h-[46px] items-center gap-3 rounded-lg border border-[#354151] bg-[#192029] px-4">
        <Search size={18} />

        <input
          type="search"
          placeholder="Search members..."
          aria-label="Search members"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="w-full min-w-0 bg-transparent text-[13px] text-[#F2F3F7] outline-none"
        />
      </label>

      {/* MEMBERS TABLE */}
      <div className="overflow-x-auto rounded-xl border border-[#354151]">
        <table className="w-full min-w-[670px] table-fixed border-collapse text-left">
          <thead className="[&_th]:border-b [&_th]:border-[#354151] [&_th]:bg-[#121A23] [&_th]:px-4 [&_th]:py-[13px] [&_th]:text-[13px] [&_th]:font-medium">
            <tr>
              <th className="w-1/2">Member</th>
              <th className="w-1/4">Role</th>
              <th className="w-1/4 text-right whitespace-nowrap">Action</th>
            </tr>
          </thead>

          <tbody className="[&_tr]:h-[76px] [&_td]:border-b [&_td]:border-[#26303D] [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_tr:last-child_td]:border-b-0">
            {filteredMembers.map((member) => {
              const isCurrentUser = member.userId === currentUserId;
              const displayName = member.user.email.split("@")[0];
              const initials = displayName.slice(0, 2).toUpperCase();

              const isBanned = member.user.status === "BANNED";

              const isLastActiveAdmin =
                member.role === "ADMIN" &&
                member.user.status === "ACTIVE" &&
                activeAdminsCount === 1;

              return (
                <tr key={member.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          member.user.avatarUrl
                            ? `${API_BASE_URL}/uploads/avatars/${member.user.avatarUrl}`
                            : defaultAvatar
                        }
                        alt={displayName}
                        className="size-10 shrink-0 rounded-full
             border border-[#354151] object-cover"
                      />

                      <div className="flex min-w-0 flex-col gap-[5px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="font-medium">
                            {displayName}
                            {isCurrentUser && " (You)"}
                          </strong>

                          {isBanned && (
                            <span
                              className="inline-flex items-center gap-1 rounded-md
        bg-[#FCA5A5]/10 px-2 py-1 text-xs
        font-medium text-[#FCA5A5]"
                            >
                              <Ban size={13} />
                              Banned
                            </span>
                          )}
                        </div>

                        <span className="wrap-anywhere text-[#ABB7C9]">
                          {member.user.email}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* ROLE COLUMN */}
                  <td>
                    {isAdmin && !isCurrentUser ? (
                      <select
                        disabled={
                          member.user.status !== "ACTIVE" || isLastActiveAdmin
                        }
                        className="cursor-pointer rounded-[7px] border 
                        border-[#354151] bg-[#111820] px-3 py-[10px]
                         text-xs text-[#F2F3F7]
                         disabled:cursor-not-allowed disabled:opacity-50
                         "
                        value={member.role}
                        aria-label={`Change role for ${member.user.email}`}
                        onChange={(event) =>
                          void onRoleChange(
                            member.userId,
                            event.target.value as Role,
                          )
                        }
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="EDITOR">EDITOR</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                    ) : (
                      <span
                        className={`inline-flex rounded-md px-1 py-[5px] text-[11px] font-semibold ${
                          member.role === "ADMIN"
                            ? "bg-[#30265C] text-[#C6B2FF]"
                            : member.role === "EDITOR"
                              ? "bg-[#19392E] text-[#8CDDB5]"
                              : "bg-[#202936] text-[#C8D1E1]"
                        }`}
                      >
                        {member.role}
                      </span>
                    )}
                  </td>

                  {/* ACTIONS COLUMN */}
                  <td className="text-right">
                    {isCurrentUser ? (
                      <span className="text-xs text-[#ABB7C9]">
                        Your account
                      </span>
                    ) : isAdmin ? (
                      <button
                        type="button"
                        disabled={isLastActiveAdmin}
                        className="mr-2 cursor-pointer rounded-[7px] border border-[#465169] 
                        bg-[#111820] px-[14px] py-[10px] text-xs text-[#FF6975]
                         hover:border-[#FF6975] hover:bg-[#321D28]
                         disabled:cursor-not-allowed disabled:opacity-50
                         "
                        onClick={() => openRemoveDialog(member)}
                      >
                        Remove
                      </button>
                    ) : (
                      <span className="text-xs text-[#ABB7C9]">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredMembers.length === 0 && (
          <p className="p-6 text-center text-[#ABB7C9]">
            No matching members found.
          </p>
        )}
      </div>

      {/* ROLE SELECTOR */}
      <p className="mt-5 border-l-2 border-[#A88AFF] bg-[#19192B] px-4 py-3 text-xs leading-[1.6] text-[#C8C4EF]">
        Admins manage access. Editors can create and edit documents Viewers have
        read-only access.
      </p>

      <dialog
        ref={removeDialogRef}
        aria-labelledby="df-remove-member-title"
        aria-describedby="df-remove-member-description"
        onClose={() => setMemberToRemove(null)}
        onCancel={(event) => {
          if (isRemoving) event.preventDefault();
        }}
        className="w-[min(550px,calc(100%-32px))] rounded-[20px] border border-[#3A485B] bg-[#151D26] p-[30px] text-[#F2F3F7] shadow-[0_20px_60px_#00000066] backdrop:bg-[#05080CCC] backdrop:backdrop-blur-[5px] max-[480px]:px-[18px] max-[480px]:py-[22px]"
      >
        <h2
          id="df-remove-member-title"
          className="mb-[18px] text-2xl font-semibold"
        >
          Remove member?
        </h2>

        <p
          id="df-remove-member-description"
          className="text-sm leading-[1.6] text-[#C5CEDC]"
        >
          <strong className="font-medium">{memberToRemove?.user.email}</strong>{" "}
          will lose access to this workspace and its documents.
        </p>

        {removeError && (
          <p className="mt-3 text-sm leading-[1.6] text-[#FF777C]" role="alert">
            {removeError}
          </p>
        )}

        <div className="mt-[30px] flex justify-end gap-[10px] max-[480px]:flex-wrap">
          <button
            type="button"
            disabled={isRemoving}
            onClick={closeRemoveDialog}
            className="min-h-[45px] cursor-pointer rounded-[7px] border border-[#39475A] bg-[#1D2633] px-[15px] text-[13px] font-semibold text-[#F2F3F7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isRemoving}
            onClick={() => void handleRemoveMember()}
            className="min-h-[45px] cursor-pointer rounded-[7px] border border-[#C94A60] bg-[#A72D43] px-[15px] text-[13px] font-semibold text-white hover:enabled:bg-[#BA3850] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRemoving ? "Removing..." : "Remove"}
          </button>
        </div>
      </dialog>
    </section>
  );
}
