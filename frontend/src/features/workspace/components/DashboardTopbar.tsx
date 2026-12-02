import { Link, useLocation } from 'react-router-dom';
import {
  PanelsTopLeft,
  ChevronRight,
  Menu,
  X,
  ArrowLeft,
  Bell,
} from 'lucide-react';
import { useNotifications } from '../../notifications/context/NotificationsContext';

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

  const isWorkspaceDetails = /^\/workspace\/[^/]+\/?$/.test(pathname);

  const isAccountSettings = pathname === '/account/settings/profile';

  const showBackButton = isWorkspaceDetails || isAccountSettings;
  const { unreadCount } = useNotifications();

  return (
    <header className="flex min-h-12 items-center gap-4 border-b border-[#26303D] bg-[#10151C] px-6 max-[900px]:px-4">
      <button
        type="button"
        className="hidden size-9 shrink-0 items-center justify-center rounded-lg hover:bg-[#242C39] max-[900px]:flex"
        onClick={onToggleSidebar}
        aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        aria-expanded={isSidebarOpen}
        aria-controls="docflow-sidebar"
      >
        {isSidebarOpen ? <X size={18} /> : <Menu size={20} />}
      </button>

      <nav
        className="flex min-w-0 items-center gap-2 text-xs text-[#ABB7C9]"
        aria-label="Breadcrumb"
      >
        {showBackButton ? (
          <Link
            to="/workspace"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg  hover:bg-[#242C39] hover:text-white"
            title="Back to Workspaces"
            aria-lable="Back to Workspaces"
          >
            <ArrowLeft size={20} />
          </Link>
        ) : (
          <PanelsTopLeft size={17} className="shrink-0" />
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
      <Link
        to="/notifications"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : 'Notifications'
        }
        className="
    ml-auto flex items-center gap-2 rounded-lg
    px-3 py-2 text-sm text-[#C8D1E1]
    hover:bg-[#242C39]
  "
      >
        <Bell size={18} />

        {unreadCount > 0 && (
          <span
            className="
        rounded-full bg-[#A88AFF]
        px-2 py-0.5 text-xs font-semibold
        text-[#0D1117]
      "
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Link>
    </header>
  );
}
