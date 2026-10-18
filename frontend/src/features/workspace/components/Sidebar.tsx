import { NavLink } from "react-router-dom";

type SidebarProps = {
    title: string
}

type SidebarItem = {
    lable: string;
    path?: string;
}

const menutItems: SidebarItem[] = [
    { lable: "Worspaces", path: "/workspace" },
    { lable: "Documents" },
    { lable: "Members" },
    { lable: "Invitations" },
    { lable: "import/export" },
]

export default function Sidebar({ title }: SidebarProps) {
    return (
        <aside className="dashboard-sidebar">
            <h2 className="sidebar-title">{title}</h2>
            <p className="sidebar-section-title">workspae</p>

            <nav aria-lable="workspace navigation">
                {menutItems.map((item) => {
                    item.path ? (
                        <NavLink
                            key={item.lable}
                            to={item.path}
                            end
                        >
                            {item.lable}
                        </NavLink>
                    ) : (
                        <span
                            key={item.lable}
                            className="sidebar-placeholde"
                            title="Coming soon"
                        >{item.lable}</span>
                    );
                })}
            </nav>
        </aside>
    );
}