import { useEffect, useState } from "react";
import {
  deleteWorkspace,
  getWorkspaceById,
  getWorkspaces,
  restoredWorkspace,
  suspendWorkspace,
} from "../services/adminService";
import {
  Folder,
  Eye,
  Trash2,
  Search,
  RefreshCcw,
  CircleAlert,
  FolderOpen,
} from "lucide-react";
import AdminWorkspaceDetails from "./AdminWorkspaceDetails";

import type {
  AdminWorkspace,
  AdminWorkspaceDetails as WorkspaceDetails,
} from "../types/admin.types";

export default function AdminWorkspaces() {
  const [workspaces, setWorkspaces] = useState<AdminWorkspace[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [retry, setRetry] = useState(0);
  const [selectWorkspaceId, setSelectWorkspaceId] = useState<string | null>(
    null,
  );

  const [workspaceToSuspend, setWorksapceToSuspend] =
    useState<AdminWorkspace | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [isSuspending, setIsSuspending] = useState(false);
  const [suspensionError, setSuspensionError] = useState<string | null>(null);

  const [workspaceToDelete, setWorkspaceToDelete] =
    useState<AdminWorkspace | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredWorkspaces = workspaces.filter((workspace) =>
    workspace.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  useEffect(() => {
    async function fetchWorkspaces() {
      try {
        const workspaces = await getWorkspaces();
        setWorkspaces(workspaces);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to retrieve workspaces",
        );
      } finally {
        setIsLoading(false);
      }
    }
    fetchWorkspaces();
  }, [retry]);

  function handleWorkspaceUpdate(updatedWorkspace: WorkspaceDetails) {
    setWorkspaces((previousWorkspaces) =>
      previousWorkspaces.map((workspace) =>
        workspace.id === updatedWorkspace.id ? updatedWorkspace : workspace,
      ),
    );
  }

  async function handleSuspendWorkspace() {
    if (!workspaceToSuspend || !suspensionReason.trim()) {
      return;
    }

    setIsSuspending(true);
    setSuspensionError(null);

    try {
      await suspendWorkspace(workspaceToSuspend.id, suspensionReason.trim());

      const updatedWorkspace = await getWorkspaceById(workspaceToSuspend.id);

      handleWorkspaceUpdate(updatedWorkspace);

      setWorksapceToSuspend(null);
      setSuspensionReason("");
    } catch (error) {
      setSuspensionError(
        error instanceof Error ? error.message : "Failed to suspend workspace",
      );
    } finally {
      setIsSuspending(false);
    }
  }
  async function handleRestoreWorkspace(id: string) {
    try {
      await restoredWorkspace(id);

      const updatedWorkspace = await getWorkspaceById(id);

      handleWorkspaceUpdate(updatedWorkspace);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to restore workspace");
    }
  }

  async function handleDeleteWorkspace() {
    if (!workspaceToDelete) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteWorkspace(workspaceToDelete.id);

      setWorkspaces((previousWorkspaces) =>
        previousWorkspaces.filter(
          (workspace) => workspace.id !== workspaceToDelete.id,
        ),
      );

      setWorkspaceToDelete(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete workspace",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex  min-h-[400px]  items-center justify-center">
        <p className="text-[#8B95A7]">Loading workspaces...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3 min-h-[400px] items-center justify-center">
        <CircleAlert size={18} className="text-[#FCA5A5]" />
        <h3 className="text-lg font-semibold text-[#C8D1E1]">
          Unable to load Workspaces
        </h3>

        <p className="text-sm text-[#8B95A7]">{error}</p>

        <button
          type="button"
          onClick={() => setRetry((prev) => prev + 1)}
          className="mt-2 flex items-center gap-2 rounded-lg
               bg-[#A88AFF] px-4 py-2 text-sm font-medium
               text-[#0D1117] hover:bg-[#9674F5]"
        >
          <RefreshCcw size={16} />
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <h2 className="text-xl font-semibold text-[#C8D1E1]">
        Workspace Management
      </h2>

      <p className="mt-1 mb-5 text-sm text-[#8B95A7]">
        View and manage all platfrom workspaces.
      </p>

      <div className="relative mb-5 max-w-sm">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8B95A7]"
        />
        <input
          type="text"
          placeholder="Search workspaces..."
          aria-label="Search workspaces"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-[#29313D]
        bg-[#151C24] py-3 pl-10 pr-3 text-sm 
        text-[#C8D1E1] outline-none focus:border-[#A88AFF]"
        />
      </div>

      <div className="w-full overflow-x-auto rounded-2xl border border-[#29313D]">
        <table className="w-full text-center border-b border-[#26303D] text-[#8B95A7]">
          <thead className="bg-[#151C24] border-b border-[#29313D]">
            <tr>
              <th className="p-4 font-medium text-left">Workspace</th>
              <th className="p-4 font-medium">Members</th>
              <th className="p-4 font-medium">Documents</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Management</th>
              <th className="p-4 font-medium">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredWorkspaces.map((workspace) => (
              <tr
                key={workspace.id}
                className="border-b border-[#26303D] last:border-b-0 hover:bg-[#1C2530]"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <Folder size={18} className="text-[#A88AFF]" />
                    <span className="font-medium text-[#C8D1E1]">
                      {workspace.name}
                    </span>
                  </div>
                </td>

                <td className="p-4 text-[#C8D1E1]">
                  {workspace._count.memberships}
                </td>
                <td className="p-4 text-[#C8D1E1]">
                  {workspace._count.documents}
                </td>

                <td className="p-4">
                  <span
                    className={`inline-block rounded-md px-2 py-1 text-xs font-semibold ${
                      workspace.status === "ACTIVE"
                        ? "bg-[#16352C] text-[#6EE7B7]"
                        : "bg-[#412B32] text-[#FCA5A5]"
                    }`}
                  >
                    {workspace.status}
                  </span>
                </td>

                <td className="p-4">
                  <span
                    className={
                      workspace.isUnmanaged
                        ? "text-yellow-400"
                        : "text-[#8B95A7]"
                    }
                  >
                    {workspace.isUnmanaged ? "Unmanaged" : "Managed"}
                  </span>
                </td>

                <td className="p-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setSelectWorkspaceId(workspace.id)}
                      type="button"
                      title="View workspace"
                      aria-label="View workspace"
                      className="rounded-lg border border-[#303B4A] bg-[#19212C] p-2.5 text-[#C8D1E1] hover:bg-[#26303D]"
                    >
                      <Eye size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (workspace.status === "ACTIVE") {
                          setWorksapceToSuspend(workspace);
                          setSuspensionReason("");
                          setSuspensionError(null);
                        } else {
                          handleRestoreWorkspace(workspace.id);
                        }
                      }}
                      className="rounded-lg border border-[#303B4A] bg-[#19212C] px-3 py-2.5 font-medium text-[#C8D1E1] hover:bg-[#26303D]"
                    >
                      {workspace.status === "ACTIVE" ? "Suspend" : "Restore"}
                    </button>

                    <button
                      type="button"
                      title="Delete workspace"
                      aria-label="Delete workspace"
                      onClick={() => {
                        setWorkspaceToDelete(workspace);
                        setDeleteError(null);
                      }}
                      className="rounded-lg border border-[#303B4A]
                    bg-[#19212C] p-2.5 text-[#C8D1E1]
                    hover:text-red-400"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filteredWorkspaces.length === 0 && (
              <tr>
                <td colSpan={10} className="p-10">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <FolderOpen size={40} className="text-[#8B95A7]" />
                    <h3 className="font-medium text-[#C8D1E1]">
                      No workspaces found
                    </h3>

                    <p className="text-sm text-[#8B95A7]">
                      {workspaces.length === 0
                        ? "There are no workspaces on the platform yet."
                        : "No workspaces match your search."}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {workspaceToSuspend && (
        <div
          className="fixed inset-0 z-50 flex items-center
    justify-center bg-black/60 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Suspend workspace"
            className="w-full max-w-md rounded-xl border
        border-[#29313D] bg-[#151C24] p-6"
          >
            <h2 className="text-xl font-semibold text-[#C8D1E1]">
              Suspend workspace
            </h2>

            <p className="mt-3 text-sm text-[#8B95A7]">
              Are you sure you want to suspend{" "}
              <span className="font-semibold text-[#C8D1E1]">
                {workspaceToSuspend.name}
              </span>
              ?
            </p>

            <p className="mt-2 text-sm text-[#8B95A7]">
              Members will lose access until the workspace is restored.
            </p>

            <label
              htmlFor="suspensionReason"
              className="block mt-5 mb-2 text-sm text-[#C8D1E1]"
            >
              Suspension reason
            </label>

            <textarea
              id="suspensionReason"
              value={suspensionReason}
              onChange={(e) => setSuspensionReason(e.target.value)}
              placeholder="Enter the suspension reason..."
              maxLength={50}
              rows={4}
              disabled={isSuspending}
              className="w-full rounded-lg border border-[#29313D]
          bg-[#0D1117] p-3 text-sm text-[#C8D1E1]
          outline-none focus:border-[#A88AFF]"
            />

            <p className="mt-1 text-right text-xs text-[#8B95A7]">
              {suspensionReason.length}/50
            </p>

            {suspensionError && (
              <p className="mt-2 text-sm text-red-400">{suspensionError}</p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={isSuspending}
                onClick={() => setWorksapceToSuspend(null)}
                className="rounded-lg border border-[#29313D]
            px-4 py-2 text-sm text-[#C8D1E1]
            disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSuspendWorkspace}
                disabled={isSuspending || !suspensionReason.trim()}
                className="rounded-lg bg-red-600 px-4 py-2
            text-sm font-medium text-white hover:bg-red-700
            disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSuspending ? "Suspending..." : "Suspend"}
              </button>
            </div>
          </div>
        </div>
      )}

      {workspaceToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center
    justify-center bg-black/60 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delete workspace"
            className="w-full max-w-md rounded-xl border
        border-[#29313D] bg-[#151C24] p-6"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="rounded-lg bg-[#412B32] p-3">
                <Trash2 size={22} className="text-red-400" />
              </div>

              <h2 className="text-xl font-semibold text-[#C8D1E1]">
                Delete workspace
              </h2>
            </div>

            <p className="text-sm text-[#C8D1E1]">
              Are you sure you want to delete{" "}
              <span className="font-semibold">{workspaceToDelete.name}</span>?
            </p>

            <p className="mt-3 text-sm text-[#8B95A7] leading-relaxed">
              All documents, memberships and invitations will be permanently
              deleted. This action cannot be undone.
            </p>

            {deleteError && (
              <p className="mt-3 text-sm text-red-400">{deleteError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setWorkspaceToDelete(null)}
                className="rounded-lg border border-[#29313D]
            bg-[#19212C] px-4 py-2 text-sm
            text-[#C8D1E1] hover:bg-[#26303D]
            disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteWorkspace}
                disabled={isDeleting}
                className="rounded-lg bg-red-600 px-4 py-2
            text-sm font-medium text-white
            hover:bg-red-700 disabled:opacity-50
            disabled:cursor-not-allowed"
              >
                {isDeleting ? "Deleting..." : "Delete workspace"}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectWorkspaceId && (
        <AdminWorkspaceDetails
          workspaceId={selectWorkspaceId}
          onClose={() => setSelectWorkspaceId(null)}
          onUpadte={handleWorkspaceUpdate}
        />
      )}
      <div className="border-t border-[#26303D] p-4 text-sm text-[#8B95A7]">
        Showing {workspaces.length} workspaces
      </div>
    </div>
  );
}
