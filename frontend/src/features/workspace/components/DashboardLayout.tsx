import type { ReactNode } from "react";
import { useState } from "react";
import "./DashboardLayout.css";
import Sidebar from "./Sidebar";
import DashboardTopbar from "./DashboardTopbar";

type props = {
    children: ReactNode;
};


export default function DashboardLayout({ children }: props) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    return (
        <div className={`dashboard-layout ${isSidebarOpen ? "mobile-sidebar-open" : ""}`}>
            <Sidebar 
                title="DocFlow"
                onClose={() => setIsSidebarOpen(false)}
            />

            <div className="dashboard-main">
                <DashboardTopbar
                    isSidebarOpen={isSidebarOpen}
                    onToggleSidebar={() => setIsSidebarOpen((current)=>!current)}
                />

                <main className="dashboard-content">
                 {children}
                </main>
            </div>
        </div>
    );
}