import { useEffect, useState } from "react";
import { CircleAlert, X } from "lucide-react";
import { changeMemberRole, getWorkspaceById } from "../services/adminService";
import type {
  AdminWorkspaceDetails as WorkspaceDetails,
  WorkspaceRole,
} from "../types/admin.types";
import defaultAvatar from "../../../assets/default-avatar.png";
import { API_BASE_URL } from "../../workspace/config/api";

type AdminWorkspaceDetailsProps = {
  workspaceId: string;
  onClose: () => void;
  onUpadte: (workspace: WorkspaceDetails) => void;
};

export default function AdminWorkspaceDetails({
  workspaceId,
  onClose,
  onUpadte,
}: AdminWorkspaceDetailsProps) {
  const [workspace, setWorkspace] = useState<WorkspaceDetails | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchWorkspace() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await getWorkspaceById(workspaceId);
        setWorkspace(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to retrieve workspace",
        );
      } finally {
        setIsLoading(false);
      }
    }

    fetchWorkspace();
  }, [workspaceId]);

  const activeAdmins =
    workspace?.memberships.filter(
      (member) => member.role === "ADMIN" && member.user.status === "ACTIVE",
    ).length ?? 0;

  async function handleRoleChange(userId: string, role: WorkspaceRole) {
    setIsUpdating(true);
    setUpdateError(null);

    try {
      await changeMemberRole(workspaceId, userId, role);
      const data = await getWorkspaceById(workspaceId);
      setWorkspace(data);
      onUpadte(data);
    } catch (error) {
      setUpdateError(
        error instanceof Error ? error.message : "Failed to change member role",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center
      justify-center bg-black/60 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Workspace details"
        className="w-full max-w-3xl max-h-[90vh]
          overflow-y-auto rounded-xl border
          border-[#29313D] bg-[#151C24] p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-[#C8D1E1]">
            Workspace details
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close workspace details"
            className="text-[#8B95A7] hover:text-white"
          >
            <X size={22} />
          </button>
        </div>

        {isLoading && <p className="text-[#8B95A7]">Loading workspace...</p>}

        {error && <p className="text-red-400">{error}</p>}

        {!isLoading && !error && workspace && (
          <div className="text-[#C8D1E1]">
            {/* Workspace information */}
            <h3 className="text-lg font-semibold">{workspace.name}</h3>

            <p className="mt-1 text-sm">Status: {workspace.status}</p>

            {/* Workspace statistics */}
            <div className="grid grid-cols-3 gap-3 my-5">
              <div className="rounded-lg border border-[#29313D] bg-[#0D1117] p-4">
                <p className="text-sm text-[#8B95A7]">Members</p>
                <p className="mt-2 font-semibold">
                  {workspace._count.memberships}
                </p>
              </div>

              <div className="rounded-lg border border-[#29313D] bg-[#0D1117] p-4">
                <p className="text-sm text-[#8B95A7]">Documents</p>
                <p className="mt-2 font-semibold">
                  {workspace._count.documents}
                </p>
              </div>

              <div className="rounded-lg border border-[#29313D] bg-[#0D1117] p-4">
                <p className="text-sm text-[#8B95A7]">Management</p>
                <p
                  className={`mt-2 font-semibold ${
                    workspace.isUnmanaged ? "text-yellow-400" : ""
                  }`}
                >
                  {workspace.isUnmanaged ? "Unmanaged" : "Managed"}
                </p>
              </div>
            </div>

            {/* Workspace members */}
            <h3 className="mb-4 font-semibold">
              Workspace members ({workspace.memberships.length})
            </h3>

            {updateError && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-3 rounded-lg
    border border-[#59303E] bg-[#321F27] p-4"
              >
                <CircleAlert size={22} className="shrink-0 text-[#FF777C]" />

                <div className="min-w-0 flex-1">
                  <p className="mt-1 break-words text-sm text-[#FFB4B8]">
                    {updateError}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Dismiss error"
                  onClick={() => setUpdateError(null)}
                  className="shrink-0 cursor-pointer text-[#FF777C]
      transition-colors hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-[#29313D]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#19212C] text-[#8B95A7]">
                  <tr>
                    <th className="p-4">Member</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Role</th>
                  </tr>
                </thead>

                <tbody>
                  {workspace.memberships.map((member) => (
                    <tr key={member.id} className="border-t border-[#29313D]">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              member.user.avatarUrl
                                ? `${API_BASE_URL}/uploads/avatars/${member.user.avatarUrl}`
                                : defaultAvatar
                            }
                            alt={member.user.name}
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.getAttribute("src") !== defaultAvatar) {
                                img.src = defaultAvatar;
                              }
                            }}
                            className="size-10 shrink-0 rounded-full
                 border border-[#354151] object-cover"
                          />

                          <div className="min-w-0">
                            <p className="font-medium">{member.user.name}</p>

                            <p className="text-sm text-[#8B95A7]">
                              {member.user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <span
                          className={
                            member.user.status === "ACTIVE"
                              ? "text-green-400"
                              : "text-red-400"
                          }
                        >
                          {member.user.status}
                        </span>
                      </td>

                      <td className="p-4">
                        <select
                          value={member.role}
                          aria-label={`Role for ${member.user.name}`}
                          disabled={
                            isUpdating ||
                            member.user.status !== "ACTIVE" ||
                            (member.role === "ADMIN" && activeAdmins === 1)
                          }
                          onChange={(e) =>
                            handleRoleChange(
                              member.user.id,
                              e.target.value as WorkspaceRole,
                            )
                          }
                          className="rounded-lg border border-[#29313D]
      bg-[#19212C] px-3 py-2 text-sm text-[#C8D1E1]
      outline-none focus:border-[#A88AFF]
      disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <option value="ADMIN">Admin</option>
                          <option value="EDITOR">Editor</option>
                          <option value="VIEWER">Viewer</option>
                        </select>
                      </td>
                    </tr>
                  ))}

                  {workspace.memberships.length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="p-6 text-center text-[#8B95A7]"
                      >
                        This workspace has no members.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
