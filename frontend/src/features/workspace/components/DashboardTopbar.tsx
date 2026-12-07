import { Link, useLocation } from "react-router-dom";
import {
  ChevronRight,
  Menu,
  X,
  ArrowLeft,
} from "lucide-react";

type DashboardTopbarProps = {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  pageName: string;
  sectionName: string;
};

export default function DashboardTopbar({
  isSidebarOpen,
  onToggleSidebar,
  pageName,
  sectionName,
}: DashboardTopbarProps) {
  const { pathname } = useLocation();

  const isDocumentEditor = /^\/workspace\/document\/[^/]+\/?$/.test(pathname);
  const isWorkspaceDetails = /^\/workspace\/[^/]+\/?$/.test(pathname);

  const isAccountSettings = pathname === "/account/settings/profile";

  const showBackButton = isWorkspaceDetails || isAccountSettings;

  return (
    <header className="flex min-h-12 items-center gap-4 border-b border-[#26303D] bg-[#10151C] px-6 max-[900px]:px-4">
      <button
        type="button"
        className="hidden size-9 shrink-0 items-center justify-center rounded-lg hover:bg-[#242C39] max-[900px]:flex"
        onClick={onToggleSidebar}
        aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={isSidebarOpen}
        aria-controls="docflow-sidebar"
      >
        {isSidebarOpen ? <X size={18} /> : <Menu size={20} />}
      </button>

      <nav
        className="flex min-w-0 items-center gap-2 text-xs text-[#ABB7C9]"
        aria-label="Breadcrumb"
      >
        {showBackButton && (
          <Link
            to="/workspace"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg  hover:bg-[#242C39] hover:text-white"
            title="Back to Workspaces"
            aria-label="Back to Workspaces"
          >
            <ArrowLeft size={20} />
          </Link>
        )}
        {(isWorkspaceDetails || isDocumentEditor) && (
          <>
            <Link to="/workspace" className="shrink-0 hover:text-white">
              My Workspaces
            </Link>
            <ChevronRight size={15} className="shrink-0" aria-hidden="true" />
          </>
        )}

        <span className="max-w-48 truncate" title={pageName}>
          {pageName}
        </span>

        {sectionName && (
          <>
            <ChevronRight size={15} className="shrink-0" />

            <span className="shrink-0 capitalize text-white">
              {sectionName}
            </span>
          </>
        )}
      </nav>
    </header>
  );
}
