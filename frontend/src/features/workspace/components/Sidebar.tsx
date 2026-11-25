import { NavLink } from 'react-router-dom';
import {
  PanelsTopLeft,
  MessageCircle,
  Bell,
  UserRound,
  UsersRound,
  Settings,
  X,
} from 'lucide-react';

import './Sidebar.css';

import { useAuth } from '../../../context/AuthContext';

type SidebarProps = {
  title: string;
  onClose?: () => void;
};

export default function Sidebar({ title, onClose }: SidebarProps) {
  {
    /* start */
  }
  const { user, avatarImageUrl } = useAuth();
  {
    /* END */
  }
  return (
    <aside id="docflow-sidebar" className="dashboard-sidebar">
      {/* LOGO */}
      <div className="df-brand">
        <span className="df-brand-logo">DF</span>
        <span>{title}</span>
        <button
          type="button"
          className="df-sidebar-close"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <X size={20} />
        </button>
      </div>

      {/* NAVIGATION */}
      <nav className="df-nav" aria-label="Main navigation">
        <NavLink to="/workspace" className="df-nav-item">
          <PanelsTopLeft size={18} />
          <span>My Workspaces</span>
        </NavLink>
        
        <NavLink to="/friends" className="df-nav-item" onClick={onClose}>
          <UsersRound size={18} />
          <span>Friends</span>
        </NavLink>

        {/* [START] mohsin par  nav is ther */}
        <NavLink to="/messages" className="df-nav-item df-nav-disabled">
          <MessageCircle size={18} />
          <span>Messages</span>
        </NavLink>

        <NavLink to="/notifications" className="df-nav-item df-nav-disabled">
          <Bell size={18} />
          <span>Notifications</span>
        </NavLink>
        {/* [END] mohsin par  nav is ther */}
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

// type SidebarItem = {
//   label: string;
//   path?: string;
// };

// const sidebarItems: SidebarItem[] = [
//   { label: "My Workspaces", path: "/workspace" },
//   { label: "Account Settings" },
// ];

// export default function Sidebar({ title }: SidebarProps) {
//   return (
//     <aside className="dashboard-sidebar">
//       <h2 className="sidebar-title">{title}</h2>

//       <p className="sidebar-section-title">WORKSPACE</p>

//       <nav aria-label="Workspace navigation">
//         {sidebarItems.map((item) =>
//           item.path ? (
//             <NavLink key={item.label} to={item.path} end>
//               {item.label}
//             </NavLink>
//           ) : (
//             <span
//               key={item.label}
//               className="sidebar-placeholder"
//             >
//               {item.label}
//             </span>
//           )
//         )}
//       </nav>
//     </aside>
//   );
// }
