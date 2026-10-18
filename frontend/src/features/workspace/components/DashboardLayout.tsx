import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import "./DashboardLayout.css";

type props = {
    children: ReactNode;
};


export default function DashboardLayout({ children }: props) {
    return (
        <div className="dashboard-layout">
            <aside className="dashboard-sidebar">

                <h2>Transcendence</h2>

                <nav>
                    <NavLink to="/workspace">
                        Workspaces
                    </NavLink>
                </nav>

            </aside>

            <main className="dashboard-content">
                {children}
            </main>
        </div>
    );
}