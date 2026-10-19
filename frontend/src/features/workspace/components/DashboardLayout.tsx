import type { ReactNode } from "react";
import "./DashboardLayout.css";
import Sidebar from "./Sidebar";

type props = {
    children: ReactNode;
};


export default function DashboardLayout({ children }: props) {
    return (
        <div className="dashboard-layout">
            <Sidebar title="Transcendence" />

            <main className="dashboard-content">
                {children}
            </main>
        </div>
    );
}