import type { ReactNode } from "react";
import "./DashboardHeaderLayout.css";


type DashboardHeaderLayoutProps = {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
};

export default function DashboardHeader({ title, subtitle, actions }: DashboardHeaderLayoutProps) {
    return (
        <header className="dashboard-header">
            <div>
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </div>
            <div className="dashboard-header-right">
                {actions}
                <div className="dashboard-avatar"
                    title="Profile placeholder">U</div>
            </div>
        </header>
    );
}