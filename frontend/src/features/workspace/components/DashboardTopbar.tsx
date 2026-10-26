import { Link, useLocation } from "react-router-dom";
import {
    PanelsTopLeft,
    ChevronRight,
    MessageCircle,
    Bell,
    Menu,
    X
} from "lucide-react";

import "./DashboardTopbar.css";

type DashboardTopbarProps = {
    isSidebarOpen : boolean;
    onToggleSidebar: () => void;
};

export default function DashboardTopbar({isSidebarOpen, onToggleSidebar}: DashboardTopbarProps) {
    const { pathname } = useLocation();

    const isWorkspaceDetails = /^\/workspace\/[^/]+$/.test(pathname);
    //change a typo headers to header
    return (
        <header className="dashboard-topbar"> 
            <button
                type="button"
                className="dashboard-menu-toggle"
                onClick={onToggleSidebar}
                aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
                aria-expanded={isSidebarOpen}
                aria-controls="docflow-sidebar"
            >
                {isSidebarOpen ? <X size={18}/> : <Menu size={20}/>}
            </button>
            <nav className="dashboard-breadcrumbs" aria-label="Breadcrumb">
                <PanelsTopLeft size={17}/>
                <Link to="/workspace">My Workspace</Link>

                {isWorkspaceDetails && (
                    <>
                        <ChevronRight size={15}/>
                        <span>Workspace</span>
                    </>
                )}
            </nav>

            <div className="dashboard-topbar-actions">
                <span 
                    className="dashboard-topbar-icon"
                    title="Messages coming soon"
                    aria-label="Messages coming soon"
                >
                    <MessageCircle size={18}/>
                </span>

                <span
                    className="dashboard-topbar-icon"
                    title="Notifications coming soon"
                    aria-label="Notifications coming soon"
                >
                    <Bell size={18}/>
                </span>
            </div>
        </header>
    );
}