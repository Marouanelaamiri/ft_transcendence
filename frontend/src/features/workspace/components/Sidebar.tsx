import { Link, NavLink } from 'react-router-dom';
import {
  PanelsTopLeft,
  MessageCircle,
  Bell,
  UserRound,
  UsersRound,
  Settings,
  X,
} from 'lucide-react';

import { useAuth } from '../../../context/AuthContext';
import { useChatInbox } from '../../chat/context/ChatInboxContext';
import { useNotifications } from '../../notifications/context/NotificationsContext';

type SidebarProps = {
  title: string;
  isSidebarOpen: boolean;
  onClose?: () => void;
};

export default function Sidebar({
  title,
  isSidebarOpen,
  onClose,
}: SidebarProps) {
  {
    /* start */
  }
  const { user, avatarImageUrl } = useAuth();
  const { unreadCount } = useNotifications(); // mozinedd
  const { totalUnread } = useChatInbox();
  {
    /* END */
  }
  return (
    <aside
      id="docflow-sidebar"
      className={`
         flex flex-col
          w-[220px] h-full shrink-0
          box-border px-[14px] py-5
          bg-linear-to-br from-[#111820] to-[#0F151B]
          border-r border-[#26303D]
          overflow-y-auto
          max-[900px]:w-full
          max-[900px]:h-auto
          max-[900px]:border-r-0
          max-[900px]:border-b
          max-[900px]:overflow-visible
          ${isSidebarOpen ? 'max-[900px]:flex' : 'max-[900px]:hidden'}
      `}
    >
      {/* LOGO */}
      <div className="mb-8 flex  items-center gap-3">
        <Link
          to="/workspace"
          onClick={onClose}
          className="flex items-center gap-3 no-underline"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#382765] text-sm font-bold text-[#C4AEFF]">
            DF
          </span>
          <span className="text-lg font-semibold text-[#F2F3F7]">{title}</span>
        </Link>
        <button
          type="button"
          className="ml-auto hidden max-[900px]:inline-flex size-8 items-center justify-center rounded-lg text-[#ABB7C9] hover:bg-[#242C39]"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <X size={20} />
        </button>
      </div>

      {/* NAVIGATION */}
      <nav className="flex flex-col gap-1" aria-label="Main navigation">
        <NavLink
          to="/workspace"
          className={({ isActive }) => `
          flex items-center gap-3
          rounded-lg px-3 py-2.5 text-sm
          transition-colors duration-200
          ${
            isActive
              ? 'bg-[#2B2358] text-[#F0EAFF]'
              : 'text-[#C8D1E1] hover:bg-[#1E2734]'
          }
        `}
        >
          <PanelsTopLeft size={18} />
          <span>My Workspaces</span>
        </NavLink>

        <NavLink to="/friends" className="df-nav-item" onClick={onClose}>
          <UsersRound size={18} />
          <span>Friends</span>
        </NavLink>

        <NavLink
          to="/messages"
          onClick={onClose}
          className={({ isActive }) => `
            flex items-center gap-3 rounded-lg
            px-3 py-2.5 text-sm
            transition-colors duration-200
            ${
              isActive
                ? 'bg-[#2B2358] text-[#F0EAFF]'
                : 'text-[#C8D1E1] hover:bg-[#1E2734]'
            }
          `}
        >
          <MessageCircle size={18} />
          <span className="min-w-0 flex-1">Messages</span>

          {totalUnread > 0 && (
            <span
              aria-label={`${totalUnread} unread messages`}
              className="
      min-w-5 rounded-full bg-[#A88AFF]
      px-1.5 py-0.5 text-center text-xs
      font-semibold text-[#0D1117]
    "
            >
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          )}
        </NavLink>

        <NavLink
          to="/notifications"
          onClick={onClose}
          className={({ isActive }) => `
    flex items-center gap-3 rounded-lg
    px-3 py-2.5 text-sm
    transition-colors duration-200
    ${
      isActive
        ? 'bg-[#2B2358] text-[#F0EAFF]'
        : 'text-[#C8D1E1] hover:bg-[#1E2734]'
    }
  `}
        >
          <Bell size={18} />

          <span className="min-w-0 flex-1">Notifications</span>

          {unreadCount > 0 && (
            <span
              aria-label={`${unreadCount} unread notifications`}
              className="
        min-w-5 rounded-full
        bg-[#A88AFF] px-1.5 py-0.5
        text-center text-xs font-semibold
        text-[#0D1117]
      "
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </NavLink>
      </nav>

      {/* PROFILE */}
      {/* START : aykassim the profile part with dat in side bar*/}
      <div className="mt-auto flex items-center gap-3 border-t border-[#26303D] px-3 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#382765] text-sm font-semibold text-[#C4AEFF]">
          {avatarImageUrl ? (
            <img
              src={avatarImageUrl}
              alt="Profile"
              className="h-full w-full object-cover"
            />
          ) : (
            user?.name?.charAt(0).toUpperCase() || <UserRound size={18} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-[#F2F3F7]">
            {user?.name || 'My Account'}
          </span>
          <span className="block truncate text-xs text-[#ABB7C9]">
            {user?.email || 'No email available'}
          </span>
        </div>

        <NavLink
          to="/account/settings/profile"
          onClick={onClose}
          aria-label="Account settings"
          title="Account settings"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#ABB7C9] transition hover:bg-[#26303D] hover:text-[#A88AFF]"
        >
          <Settings size={20} />
        </NavLink>
      </div>
      {/* END */}
    </aside>
  );
}
