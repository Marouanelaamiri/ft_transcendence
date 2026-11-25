import { useState } from "react";
import Sidebar from "./Sidebar";
import DashboardTopbar from "./DashboardTopbar";
import { Outlet, useMatch } from "react-router-dom";

export default function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isEditor = Boolean(useMatch("/workspace/document/:documentId"));
  return (
    <div
      className={`
          relative flex w-full overflow-hidden
          bg-[#0D1117] text-[#F2F3F7] font-[system-ui]
          max-[900px]:flex-col
          ${isEditor
            ? "h-dvh"
            : "h-screen max-[900px]:h-auto max-[900px]:min-h-dvh max-[900px]:overflow-visible"}
          dashboard-layout
          ${isSidebarOpen ? "mobile-sidebar-open" : ""}
        `}
    >
      <div
        className={`shrink-0 max-[900px]:hidden
          ${isEditor ? "max-[900px]:absolute max-[900px]:inset-x-0 max-[900px]:top-12 max-[900px]:bottom-0 max-[900px]:z-[110] max-[900px]:overflow-y-auto max-[900px]:bg-[#111820]" : ""}
          ${isSidebarOpen ? "max-[900px]:!flex" : ""}`}
      >
        <Sidebar
          title="DocFlow"
          isSidebarOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
      </div>

      <div
        className={`flex flex-1 flex-col min-w-0 min-h-0 max-[900px]:w-full
          ${isEditor ? "" : "h-full max-[900px]:h-auto max-[900px]:flex-none max-[900px]:overflow-visible"}`}
      >
        <div className="shrink-0">
          <DashboardTopbar
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen((current) => !current)}
          />
        </div>
        <main
          className={`dashboard-content flex-1 min-w-0 min-h-0 bg-[#0D1117] max-[900px]:w-full
            ${isEditor
              ? "flex overflow-hidden"
              : "p-6 overflow-y-auto overflow-x-hidden max-[900px]:h-auto max-[900px]:flex-none max-[900px]:px-4 max-[900px]:py-5 max-[900px]:overflow-visible"}
            ${isEditor && isSidebarOpen ? "max-[900px]:invisible" : ""}`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
