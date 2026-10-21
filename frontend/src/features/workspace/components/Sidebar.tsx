
import { NavLink } from "react-router-dom";
import {
  PanelsTopLeft,
  MessageCircle,
  Bell,
  UserRound,
  Settings,
  X
} from "lucide-react";

import "./Sidebar.css";

type SidebarProps = {
  title: string;
  onClose?: () => void;
};

export default function  Sidebar({ title, onClose }: SidebarProps) {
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
                    <X size={20}/>
                </button>
            </div>

            {/* NAVIGATION */}
            <nav className="df-nav" aria-label="Main navigation">
                <NavLink to="/workspace" className="df-nav-item">
                    <PanelsTopLeft size={18}/>
                    <span>My Workspaces</span>
                </NavLink>

                {/* [START] mohsin par  nav is ther */}
                <NavLink to="/messages" className="df-nav-item df-nav-disabled">
                    <MessageCircle size={18}/>
                    <span>Messages</span>
                </NavLink>

                <NavLink to="/notifications" className="df-nav-item df-nav-disabled">
                    <Bell size={18}/>
                    <span>Notifications</span>
                </NavLink>
                  {/* [END] mohsin par  nav is ther */}
            </nav>

            {/* RECENT DOCUMENTS */}
            <section className="df-recent">
                <h2> Recent Documents </h2>
                <p>No Recent documents yet</p>
            </section>

            {/* PROFILE */}
            <div className="df-profile">
                <div className="df-avatar">
                    <UserRound size={18}/>
                </div>
                <div className="df-profile-info">
                    <span>My Account</span>
                    <small>Profile coming soon</small>
                </div>

                <Settings size={18} className="df-settings-icon" />
            </div>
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
