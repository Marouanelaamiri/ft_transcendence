import type { ReactNode } from "react";
import "./DashboardLayout.css";
import Sidebar from "./Sidebar";
import DashboardTopbar from "./DashboardTopbar";

type props = {
    children: ReactNode;
};


export default function DashboardLayout({ children }: props) {
    return (
        <div className="dashboard-layout">
            <Sidebar title="DocFlow" />

            <div className="dashboard-main">
                <DashboardTopbar />

                <main className="dashboard-content">
                 {children}
                </main>
            </div>
        </div>
    );
}