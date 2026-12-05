import { useEffect, useState } from "react";
import { AdminAction, adminAuditLog } from "../types/admin.types";
import { getAuditLogs } from "../services/adminService";
import {
  CircleAlert,
  ClipboardList,
  Logs,
  RefreshCcw,
  Search,
} from "lucide-react";

export const actionLabels: Record<AdminAction, string> = {
  USER_CREATED: "Create user",
  USER_UPDATED: "Update user",
  USER_DELETED: "Delete user",
  USER_BANNED: "Ban user",
  USER_UNBANNED: "Unban user",
  WORKSPACE_SUSPENDED: "Suspend workspace",
  WORKSPACE_RESTORED: "Restore workspace",
  WORKSPACE_DELETED: "Delete workspace",
  MEMBER_ROLE_UPDATED: "Update member role",
};

export default function AdminAuditLogs() {
  const [auditLogs, setAuditLogs] = useState<adminAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();

  const filteredLogs = auditLogs.filter(
    (log) =>
      actionLabels[log.action].toLowerCase().includes(query) ||
      log.targetName.toLowerCase().includes(query) ||
      (log.reason ?? "").toLowerCase().includes(query) ||
      log.admin.name.toLowerCase().includes(query),
  );

  useEffect(() => {
    async function loadAuditLogs() {
      try {
        const data = await getAuditLogs();
        setAuditLogs(data);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Failed to load Audit logs",
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadAuditLogs();
  }, [retry]);

  if (isLoading) {
    return (
      <div className="flex  min-h-[400px]  items-center justify-center">
        <p className="text-[#8B95A7]">Loading Audit logs...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3 min-h-[400px] items-center justify-center">
        <CircleAlert size={18} className="text-[#FCA5A5]" />
        <h3 className="text-lg font-semibold text-[#C8D1E1]">
          Unable to load Audit Logs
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
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-[#C8D1E1]">Audit Logs</h2>

        <p className="mt-1 text-sm text-[#8B95A7]">
          View administrative changes made across the platform.
        </p>
      </div>

      <div className="relative mb-5 max-w-sm">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8B95A7]"
        />

        <input
          type="text"
          placeholder="Search audit logs..."
          aria-label="Search audit logs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-[#29313D]
      bg-[#151C24] py-3 pl-10 pr-4 text-sm
      text-[#C8D1E1] outline-none focus:border-[#A88AFF]"
        />
      </div>

      <div
        className="w-full overflow-x-auto rounded-2xl
        border border-[#29313D]"
      >
        <table
          className="w-full min-w-[850px] table-fixed
          border-collapse text-left text-sm"
        >
          <thead
            className="bg-[#151C24] border-b
            border-[#29313D] text-[#C8D1E1]"
          >
            <tr>
              <th className="p-4 font-medium">Action</th>
              <th className="p-4 font-medium">Target</th>
              <th className="p-4 font-medium">Reason</th>
              <th className="p-4 font-medium">Performed by</th>
              <th className="p-4 font-medium">Time</th>
            </tr>
          </thead>

          <tbody>
            {filteredLogs.map((log) => (
              <tr
                key={log.id}
                className="border-b border-[#29313D]
                  last:border-b-0 hover:bg-[#151C24]
                  text-[#C8D1E1]"
              >
                <td className="p-4">{actionLabels[log.action]}</td>

                <td className="p-4 break-words">{log.targetName}</td>

                <td className="p-4 break-words">{log.reason || "—"}</td>

                <td className="p-4">{log.admin.name}</td>

                <td className="p-4 whitespace-nowrap">
                  {new Date(log.createAt).toLocaleString()}
                </td>
              </tr>
            ))}

            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="p-10">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <ClipboardList size={40} className="text-[#8B95A7]" />
                    <h3 className="font-medium text-[#C8D1E1]">
                      No audit logs found
                    </h3>

                    <p className="text-sm text-[#8B95A7]">
                      {auditLogs.length === 0
                        ? "No administrative activity has been recorded yet."
                        : "No audit logs match your search."}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-sm text-[#8B95A7]">
        {filteredLogs.length} of {auditLogs.length} audit logs
      </p>
    </div>
  );
}
