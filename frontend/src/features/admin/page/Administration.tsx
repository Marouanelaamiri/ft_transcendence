import { useState } from "react";
import { AdminTab } from "../types/admin.types";
import AdminTabs from "../components/AdminTabs";
import AdminWorkspaces from "../components/AdminWorkspaces";
import AdminUsers from "../components/AdminUsers";
import AdminAuditLogs from "../components/AdminAuditLogs";
import AdminOverView from "../components/AdminOverview";

export default function Administration() {
  const [activeTab, setActiveTab] = useState<AdminTab>("workspaces");
  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#C8D1E1]">Administration</h1>

        <p className="mt-2 text-sm text-[#8B95A7]">
          Manage users, workspaces and platform permissions.
        </p>
      </div>

      <AdminTabs activeTab={activeTab} onTabChange={setActiveTab} />
      {activeTab === "overview" && (
        <div>
          {" "}
          <AdminOverView />{" "}
        </div>
      )}

      {activeTab === "users" && (
        <div>
          {" "}
          <AdminUsers />{" "}
        </div>
      )}

      {activeTab === "workspaces" && (
        <div>
          <AdminWorkspaces />
        </div>
      )}

      {activeTab === "audit-logs" && (
        <div>
          {" "}
          <AdminAuditLogs />{" "}
        </div>
      )}
    </div>
  );
}
