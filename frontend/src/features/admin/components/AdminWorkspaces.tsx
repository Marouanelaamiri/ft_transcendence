import { useEffect, useState } from "react";
import { getWorkspaces } from "../services/adminService";
import { AdminWorkspace } from "../types/admin.types";
import { Folder, Eye, Trash2, Search } from "lucide-react";
import AdminWorkspaceDetails from "./AdminWorkspaceDetails";

export default function AdminWorkspaces() {
  const [workspaces, setWorkspaces] = useState<AdminWorkspace[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectWorkspaceId, setSelectWorkspaceId] = useState<string | null>(
    null,
  );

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
  }, []);

  if (isLoading) {
    return (
      <div className="p-5 text-[#8B95A7] justify-center items-center">
        Loading workspaces...
      </div>
    );
  }

  if (workspaces.length === 0) {
    return <div className="p-5 text-[#8B95A7]">No workspaces found.</div>;
  }

  if (error) {
    return <div className="p-5 text-red-400">{error}</div>;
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
        <table className="w-full border-b border-[#26303D] text-[#8B95A7]">
          <thead className="bg-[#151C24] border-b border-[#29313D]">
            <tr>
              <th className="p-4 font-medium">Workspace</th>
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
                </td>

                <td>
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
                  <div className="flex items-center gap-2">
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
                      className="rounded-lg border border-[#303B4A] bg-[#19212C] px-3 py-2.5 font-medium text-[#C8D1E1] hover:bg-[#26303D]"
                    >
                      {workspace.status === "ACTIVE" ? "Suspend" : "Restore"}
                    </button>

                    <button
                      type="button"
                      title="Delete workspace"
                      aria-label="Delete workspace"
                      className="rounded-lg border border-[#303B4A] bg-[#19212C] p-2.5 text-[#C8D1E1] hover:text-red-400"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectWorkspaceId && (
        <AdminWorkspaceDetails
          workspaceId={selectWorkspaceId}
          onClose={() => setSelectWorkspaceId(null)}
        />
      )}
      <div className="border-t border-[#26303D] p-4 text-sm text-[#8B95A7]">
        Showing {workspaces.length} workspaces
      </div>
    </div>
  );
}
