import { Link, useLocation } from "react-router-dom";
import {
    PanelsTopLeft,
    ChevronRight,
    MessageCircle,
    Bell,
} from "lucide-react";

import "./DashboardTopbar.css";

export default function DashboardTopbar() {
    const { pathname } = useLocation();

    const isWorkspaceDetails = /^\/workspace\/[^/]+$/.test(pathname);

    return (
        <headers className="dashboard-topbar">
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
        </headers>
    );
}