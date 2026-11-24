
import { PanelsTopLeft, ChevronRight, Menu, X } from "lucide-react";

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
        <PanelsTopLeft size={17} className="shrink-0" />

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
