import { useState } from "react";
import Sidebar from "./Sidebar";
import DashboardTopbar from "./DashboardTopbar";
import { Outlet } from "react-router";

export default function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  return (
    <div
      className={`
          flex h-screen w-full overflow-hidden
          bg-[#0D1117] text-[#F2F3F7] font-[system-ui]
          max-[900px]:flex-col
          max-[900px]:h-auto
          max-[900px]:min-h-dvh
          max-[900px]:overflow-visible
          dashboard-layout
          ${isSidebarOpen ? "mobile-sidebar-open" : ""}
        `}
    >
      <div
        className={`max-[900px]:hidden
          ${isSidebarOpen ? "max-[900px]:!flex" : ""}`}
      >
        <Sidebar
          title="DocFlow"
          isSidebarOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
      </div>

      <div
        className="
        flex flex-1 flex-col min-w-0 min-h-0 h-full
        max-[900px]:w-full
        max-[900px]:h-auto
        max-[900px]:flex-none
        max-[900px]:overflow-visible
      "
      >
        <DashboardTopbar
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((current) => !current)}
        />
        

        <main
          className="
          dashboard-content flex-1 min-w-0 min-h-0 p-6
          bg-[#0D1117]
          overflow-y-auto overflow-x-hidden
          max-[900px]:w-full
          max-[900px]:h-auto
          max-[900px]:flex-none
          max-[900px]:px-4
          max-[900px]:py-5
          max-[900px]:overflow-visible
        "
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
