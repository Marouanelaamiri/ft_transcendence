
import { NavLink } from "react-router-dom";

type SidebarProps = {
  title: string;
};

type SidebarItem = {
  label: string;
  path?: string;
};

const sidebarItems: SidebarItem[] = [
  { label: "My Workspaces", path: "/workspace" },
  { label: "Account Settings" },
];

export default function Sidebar({ title }: SidebarProps) {
  return (
    <aside className="dashboard-sidebar">
      <h2 className="sidebar-title">{title}</h2>

      <p className="sidebar-section-title">WORKSPACE</p>

      <nav aria-label="Workspace navigation">
        {sidebarItems.map((item) =>
          item.path ? (
            <NavLink key={item.label} to={item.path} end>
              {item.label}
            </NavLink>
          ) : (
            <span
              key={item.label}
              className="sidebar-placeholder"
            >
              {item.label}
            </span>
          )
        )}
      </nav>
    </aside>
  );
}
