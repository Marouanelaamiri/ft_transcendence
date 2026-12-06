import { useState, type FormEvent } from "react";
import {
  Send,
  ChevronDown,
  CircleAlert,
  TriangleAlert,
  ShieldAlert,
  MailX,
  X,
} from "lucide-react";
import { Invitation, Role } from "../types/workspaces.types";

const headerStyle =
  "bg-[#121A23] px-4 py-3 border-b border-[#354151] text-xs font-medium";
const cellStyle =
  "border-b border-[#26303D] px-4 py-4 text-sm last-of-type:border-b-0";

const roleStyle = "rounded-md px-2 py-1 text-xs font-semibold";

const roleColors = {
  ADMIN: "bg-[#30265C] text-[#C6B2FF]",
  EDITOR: "bg-[#19392E] text-[#8CDDB5]",
  VIEWER: "bg-[#202936] text-[#C8D1E1]",
};

const messageStyles = {
  success: "bg-[#19392E] border-[#28563E] text-[#8CDDB5]",
  warning: "bg-[#3B2F1B] border-[#66502C] text-[#FFD589]",
  error: "bg-[#321F27] border-[#59303E] text-[#FF777C]",
};

const messageIcons = {
  success: CircleAlert,
  warning: TriangleAlert,
  error: CircleAlert,
};

const actionButtonStyle =
  "h-10 rounded-lg border border-[#354151] bg-[#192029] px-3 text-xs whitespace-nowrap cursor-pointer";

type porps = {
  pendingInvitations: Invitation[];
  inviteEmail: string;
  inviteRole: Role;
  inviteMessage: {
    text: string;
    type: "success" | "warning" | "error";
  } | null;
  currentUserRole?: Role;
  onEmailChange: (email: string) => void;
  onRoleChange: (role: Role) => void;
  onInvite: () => Promise<void>;
  onCancel: (invitationId: string) => Promise<void>;
};

function formatExpiry(expiresAt: string): string {
  const minutes = Math.ceil(
    (new Date(expiresAt).getTime() - Date.now()) / (1000 * 60),
  );
  if (minutes <= 0) return "Expired";

  if (minutes >= 1440) {
    const days = Math.floor(minutes / 1440);
    return `Expires in ${days} day${days > 1 ? "s" : ""}`;
  }
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    return `Expires in ${hours} hour${hours > 1 ? "s" : ""}`;
  }
  return `Expires in ${minutes} minutes`;
}

export default function WorkspaceInvitations({
  pendingInvitations,
  inviteEmail,
  inviteRole,
  inviteMessage,
  currentUserRole,
  onEmailChange,
  onRoleChange,
  onInvite,
  onCancel,
}: porps) {
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const [invitationToCancel, setInvitationsCancel] =
    useState<Invitation | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCacnelError] = useState<String>("");

  const isAdmin = currentUserRole === "ADMIN";

  const MessageIcon = inviteMessage ? messageIcons[inviteMessage.type] : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    setIsSending(true);
    setActionError("");

    try {
      await onInvite();
    } catch (error) {
      setActionError("Failed to send invitation.");
    } finally {
      setIsSending(false);
    }
  }

  async function handleCopy(invitation: Invitation) {
    const link = `${window.location.origin}/workspace/invitations/${invitation.token}/accept`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(invitation.id);
      setActionError("");
    } catch (error) {
      setActionError("Failed to copy invitation link.");
    }
  }

  async function handleCancelInvitation() {
    if (!invitationToCancel || isCancelling) return;
    setIsCancelling(true);
    setCacnelError("");

    try {
      await onCancel(invitationToCancel.id);
      setInvitationsCancel(null);
    } catch (error) {
      setCacnelError("Failed to cancel invitation");
    } finally {
      setIsCancelling(false);
    }
  }

  const isInvitaionPending = pendingInvitations.some(
    (invitation) => invitation.id === invitationToCancel?.id,
  );

  if (!isAdmin) {
    return (
      <section
        className="flex min-h-[350px] flex-col items-center justify-center gap-4 rounded-xl border
      border-[#26303D] bg-[#111820] px-6 py-12 text-center"
      >
        <div className="flex size-20 items-center justify-center rounded-full bg-[#A88AFF]/10">
          <ShieldAlert size={18} className="text-[#A88AFF]" />
        </div>

        <h2 className="text-xl font-semibold text-[#F2F3F7]">
          Restricted Access
        </h2>

        <div className="max-w-sm space-y-2">
          <p className="text-sm text-[#8B95A7]">
            Only workspace administrators can send and manage Invitations.
          </p>

          <p className="text-sm text-[#8B95A7]">
            Contact you workspace administrator if you need to invite someone
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full">
      {/* INVITATION FORM */}
      <div className="mb-8 rounded-[10px] border border-[#354151] bg-[#121A23] p-6">
        <h2 className="mb-2 text-xl font-semibold">Invite a teammate</h2>

        <p className="mb-[26px] text-[13px] text-[#ABB7C9]">
          Give the right people access to this workspace.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="flex items-end gap-3 max-md:flex-col max-md:items-stretch">
            <label className="flex min-w-0 flex-1 flex-col gap-2">
              Email address
              <input
                className="h-12 w-full rounded-lg border border-[#354151] bg-[#192029] px-4 text-sm text-white"
                type="email"
                required
                placeholder="teammate@example.com"
                value={inviteEmail}
                onChange={(event) => onEmailChange(event.target.value)}
              />
            </label>

            <label className="flex w-40 flex-col gap-2 max-md:w-full">
              Role
              <div className="relative">
                <select
                  value={inviteRole}
                  onChange={(event) => onRoleChange(event.target.value as Role)}
                  className="h-12 w-full appearance-none rounded-lg border border-[#354151] bg-[#192029] px-4 pr-10 text-sm text-white"
                >
                  <option value="VIEWER">Viewer</option>
                  <option value="EDITOR">Editor</option>
                  <option value="ADMIN">Admin</option>
                </select>

                <ChevronDown
                  size={18}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
                />
              </div>
            </label>

            <button
              type="submit"
              className="flex h-12 items-center justify-center gap-2 rounded-lg border border-[#7649FF] bg-linear-to-br from-[#8050FF] to-[#5932FF] px-4 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={isSending}
            >
              <Send size={17} />
              {isSending ? "Sending..." : "Send Invitation"}
            </button>
          </div>
        </form>
        {inviteMessage && MessageIcon && (
          <div
            role={inviteMessage.type === "error" ? "alert" : "status"}
            className={`mt-4 flex items-center gap-3
      rounded-lg border p-3 text-sm
      ${messageStyles[inviteMessage.type]}`}
          >
            <MessageIcon size={20} className="shrink-0" />

            <p>{inviteMessage.text}</p>
          </div>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-lg
    border border-[#59303E] bg-[#321F27] p-4"
        >
          <CircleAlert size={22} className="shrink-0 text-[#FF777C]" />

          <p className="min-w-0 flex-1 break-words text-sm text-[#FF777C]">
            {actionError}
          </p>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setActionError("")}
            className="shrink-0 cursor-pointer text-[#FF777C]
      transition-colors hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* PENDING INVITATIONS */}
      <div className="mb-4 text-xl font-semibold">
        <h2 className="mb-4 text-xl font-semibold">
          Pending Invitations{" "}
          <span className="text-sm font-normal text-[#ABB7C9]">
            {pendingInvitations.length}
          </span>
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[#354151]">
          <table className="w-full min-w-[750px] border-collapse text-left">
            <thead>
              <tr>
                <th className={headerStyle}>Email</th>
                <th className={headerStyle}>Role</th>
                <th className={headerStyle}>Expires</th>
                <th className={`${headerStyle} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingInvitations.map((invitation) => (
                <tr key={invitation.id}>
                  <td className={cellStyle}>
                    <div className="flex flex-col items-start gap-2">
                      <span>{invitation.email}</span>

                      <span className="rounded-md bg-[#3B2F1B] px-2 py-1 text-xs font-semibold text-[#FFD589]">
                        Pending
                      </span>
                    </div>
                  </td>
                  <td className={cellStyle}>
                    <span
                      className={`${roleStyle} ${roleColors[invitation.role]}`}
                    >
                      {invitation.role}
                    </span>
                  </td>

                  {/* EXPIRES COLUMN */}
                  <td className={cellStyle}>
                    {formatExpiry(invitation.expiresAt)}
                  </td>

                  {/* ACTIONS COLUMN */}
                  <td className={`${cellStyle} text-right`}>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        className={`${actionButtonStyle} text-white`}
                        onClick={() => void handleCopy(invitation)}
                      >
                        {copiedId === invitation.id ? "Copied!" : "Copy Link"}
                      </button>

                      <button
                        type="button"
                        className={`${actionButtonStyle} text-[#FF6975]`}
                        onClick={() => {
                          setInvitationsCancel(invitation);
                          setCacnelError("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pendingInvitations.length === 0 && (
            <p className="p-6 text-center text-sm text-[#ABB7C9]">
              No pending invitations.
            </p>
          )}
        </div>
      </div>

      {invitationToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center
    justify-center bg-black/60 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cancel invitation"
            className="w-full max-w-md rounded-xl border
      border-[#29313D] bg-[#151C24] p-6"
          >
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-[#412B32] p-3">
                <MailX size={22} className="text-red-400" />
              </div>

              <h2 className="text-xl font-semibold text-[#C8D1E1]">
                Cancel invitation
              </h2>
            </div>

            <p className="text-sm text-[#C8D1E1] break-words">
              Are you sure you want to cancel the invitation sent to{" "}
              <span className="font-semibold">{invitationToCancel.email}</span>?
            </p>

            <p className="mt-3 text-sm text-[#8B95A7]">
              The invitation link will no longer be valid. You can send a new
              invitation later.
            </p>

            {!isInvitaionPending && !isCancelling && (
              <p className="mt-3 text-sm text-[#FBBF24]">
                This invitation is no longer available.
              </p>
            )}

            {cancelError && (
              <p className="mt-3 text-sm text-red-400">{cancelError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setInvitationsCancel(null)}
                className="rounded-lg border border-[#29313D]
          bg-[#19212C] px-4 py-2 text-sm text-[#C8D1E1]
          disabled:opacity-50 cursor-pointer"
              >
                Go back
              </button>

              <button
                type="button"
                onClick={() => handleCancelInvitation(invitationToCancel)}
                disabled={isCancelling || !isInvitaionPending}
                className="rounded-lg bg-red-600 px-4 py-2
          text-sm font-medium text-white hover:bg-red-700
          disabled:opacity-50 disabled:cursor-not-allowed
          cursor-pointer"
              >
                {isCancelling ? "Cancelling..." : "Cancel invitation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
