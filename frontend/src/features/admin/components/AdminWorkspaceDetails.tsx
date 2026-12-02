import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getWorkspaceById } from "../services/adminService";
import type { AdminWrokspaceDetails as WorkspaceDetails } from "../types/admin.types";

type AdminWorkspaceDetailsProps = {
  workspaceId: string;
  onClose: () => void;
};

export default function AdminWorkspaceDetails({
  workspaceId,
  onClose,
}: AdminWorkspaceDetailsProps) {
  const [workspace, setWorkspace] = useState<WorkspaceDetails | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
                        <p className="font-medium">{member.user.name}</p>

                        <p className="text-sm text-[#8B95A7]">
                          {member.user.email}
                        </p>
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

                      <td className="p-4">{member.role}</td>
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
