import { useEffect, useState } from "react";
import { adminAuditLog, AdminUser, AdminWorkspace } from "../types/admin.types";
import {
  getAuditLogs,
  getUsers,
  getWorkspaces,
} from "../services/adminService";
import {
  AlertTriangle,
  Ban,
  CircleAlert,
  Folder,
  FolderCheck,
  Lock,
  RefreshCcw,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";

import { actionLabels } from "./AdminAuditLogs";

export default function AdminOverView() {
  const [users, setUsers] = useState<AdminUser[]>([]);

  const [retry, setRetry] = useState(0);

  const [workspaces, setWorkspaces] = useState<AdminWorkspace[]>([]);

  const [auditLogs, setAuditLogs] = useState<adminAuditLog[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const recentLogs = auditLogs.slice(0, 5);

  useEffect(() => {
    async function fetchOverViewData() {
      try {
        const [usersData, workspaceData, auditLogsData] = await Promise.all([
          getUsers(),
          getWorkspaces(),
          getAuditLogs(),
        ]);

        setUsers(usersData);
        setWorkspaces(workspaceData);
        setAuditLogs(auditLogsData);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load overview data",
        );
      } finally {
        setIsLoading(false);
      }
    }
    fetchOverViewData();
  }, [retry]);

  const totalUsers = users.length;

  const activeUsers = users.filter((user) => user.status === "ACTIVE").length;

  const bannedUsers = users.filter((user) => user.status === "BANNED").length;

const deletedUsers = new Set(
  auditLogs
    .filter((log) => log.action === "USER_DELETED")
    .map((log) => log.targetId),
).size;

  const totalWorkspaces = workspaces.length;

  const activeWorkspaces = workspaces.filter(
    (workspace) => workspace.status === "ACTIVE",
  ).length;

  const suspendedWorkspaces = workspaces.filter(
    (workspace) => workspace.status === "SUSPENDED",
  ).length;

  const unmanagedWorkspaces = workspaces.filter(
    (workspace) => workspace.isUnmanaged,
  ).length;

  const stats = [
    {
      label: "Total users",
      value: totalUsers,
      icon: Users,
      color: "#A88AFF",
    },
    {
      label: "Active users",
      value: activeUsers,
      icon: UserCheck,
      color: "#6EE7B7",
    },
    {
      label: "Banned users",
      value: bannedUsers,
      icon: Ban,
      color: "#FCA5A5",
    },
    {
      label: "Deleted users",
      value: deletedUsers,
      icon: UserX,
      color: "#94A3B8",
    },
    {
      label: "Total workspaces",
      value: totalWorkspaces,
      icon: Folder,
      color: "#A88AFF",
    },
    {
      label: "Active workspaces",
      value: activeWorkspaces,
      icon: FolderCheck,
      color: "#6EE7B7",
    },
    {
      label: "Suspended",
      value: suspendedWorkspaces,
      icon: Lock,
      color: "#FCA5A5",
    },
    {
      label: "Unmanaged",
      value: unmanagedWorkspaces,
      icon: AlertTriangle,
      color: "#FBBF24",
    },
  ];

  //<div className="flex min-h-[400px] items-center justify-center">
  //   <p className="text-sm text-[#8B95A7]"></p>
  if (isLoading) {
    return (
      <div className="flex  min-h-[400px]  items-center justify-center">
        <p className="text-[#8B95A7]">Loading overview...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3 min-h-[400px] items-center justify-center">
        <CircleAlert size={18} className="text-[#FCA5A5]" />
        <h3 className="text-lg font-semibold text-[#C8D1E1]">
          Unable to load overview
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
        <h2 className="text-xl font-semibold text-[#C8D1E1]">
          Platform Overview
        </h2>

        <p className="mt-2 text-sm text-[#8B95A7]">
          Monitor your platform's users, workspaces and activity.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#29313D]
              bg-[#151C24] p-4"
            >
              <Icon size={22} color={stat.color} />

              <p className="mt-5 text-sm text-[#8B95A7]">{stat.label}</p>

              <p className="mt-3 text-3xl font-semibold text-[#C8D1E1]">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <h3 className="mb-4 text-lg font-semibold text-[#C8D1E1]">
          Recent administrative activity
        </h3>

        <div className="w-full overflow-x-auto rounded-2xl border border-[#29313D]">
          <table className="w-full min-w-[850px] table-fixed border-collapse text-left text-sm">
            <thead className="bg-[#151C24] border-b border-[#29313D] text-[#C8D1E1]">
              <tr>
                <th className="p-4 font-medium">Action</th>
                <th className="p-4 font-medium">Target</th>
                <th className="p-4 font-medium">Reason</th>
                <th className="p-4 font-medium">Performed by</th>
                <th className="p-4 font-medium">Time</th>
              </tr>
            </thead>

            <tbody>
              {recentLogs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-[#29313D] 
              last:border-b-0 hover:bg-[#151C24] text-[#C8D1E1]"
                >
                  <td className="p-4">
                    {actionLabels[log.action] ?? log.action}
                  </td>

                  <td className="p-4">{log.targetName}</td>

                  <td className="p-4 break-words">{log.reason || "—"}</td>

                  <td className="p-4">{log.admin.name}</td>

                  <td className="p-4 break-words">
                    {new Date(log.createAt).toLocaleString()}
                  </td>
                </tr>
              ))}

              {recentLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-[#8B95A7]">
                    No administrative activity yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
