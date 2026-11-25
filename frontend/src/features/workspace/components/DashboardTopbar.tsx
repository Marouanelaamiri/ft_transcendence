import { Link, useLocation } from "react-router-dom";
import {
  PanelsTopLeft,
  ChevronRight,
  MessageCircle,
  Bell,
  Menu,
  X,
} from "lucide-react";

type DashboardTopbarProps = {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
};
export default function DashboardTopbar({
  isSidebarOpen,
  onToggleSidebar,
}: DashboardTopbarProps) {
  const { pathname } = useLocation();

  const isWorkspaceDetails = /^\/workspace\/[^/]+$/.test(pathname);
  return (
    <header
      className="
            flex items-center justify-between
            gap-4 min-h-12 px-6
            bg-[#10151C]
            border-b border-[#26303D]
            max-[900px]:px-4
            max-[900px]:gap-[10px]
            "
    >
      <button
        className="
            hidden max-[900px]:inline-flex
            w-[34px] h-[34px] justify-center items-center
            rounded-[7px] 
            hover:bg-[#242C39]
            shrink-0
        "
        type="button"
        onClick={onToggleSidebar}
        aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={isSidebarOpen}
        aria-controls="docflow-sidebar"
      >
        {isSidebarOpen ? <X size={18} /> : <Menu size={20} />}
        
      </button>
      <nav className="flex items-center gap-2 min-w-0 test-[#ABB7C9] text-xs  max-[900px]:flex-1" aria-label="Breadcrumb">
        <PanelsTopLeft size={17} />
        <Link 
            to="/workspace"
            className="text-[#C8D1E1] hover:text-[#A88AFF]"
            >My Workspace</Link>

        {isWorkspaceDetails && (
          <>
            <ChevronRight size={15} className="shrink-0"/>
            <span className="truncate">Workspace</span>
          </>
        )}
      </nav>

      <div className="flex items-center gap-2 shrink-0">
        <span
          className="flex  size-8 items-center justify-center text-[#ABB7C9]"
          title="Messages coming soon2222"
          aria-label="Messages coming soon11"
        >
          <MessageCircle size={18} />
        </span>

        <span
          className="flex size-8 items-center justify-center text-[#ABB7C9]"
          title="Notifications coming soon"
          aria-label="Notifications coming soon"
        >
          <Bell size={18} />
        </span>
      </div>
    </header>
  );
}
