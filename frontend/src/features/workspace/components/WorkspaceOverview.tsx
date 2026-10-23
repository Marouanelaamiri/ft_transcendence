import {
    Files, 
    UsersRound, 
    ShieldCheck, 
    FolderOpen, 
    Plus, 
    ArrowRight 
} from 'lucide-react';

import "./WorkspaceOverview.css";

type WorkspaceOverviewProps = {
    memberCount: number;
    documentCount?: number;
    role?: 'ADMIN' | 'EDITOR' | 'VIEWER';
    onOpenDocuments?: () => void;
}

export default function WorkspaceOverview({ memberCount, documentCount, role, onOpenDocuments }: WorkspaceOverviewProps) {
    
    // const canCreateDocument = role === 'ADMIN' || role === 'EDITOR';

    return (
        <section className="df-overview">

            {/* INTRODUCTION */}
            <div className="df-overview-heading">
                <div>
                    <h2>A little context, A clear next step.</h2>
                    <p>Pick up where your team left off.</p>
                </div>

                {/* {canCreateDocument && (
                    <button
                        type="button"
                        className="df-overview-create"
                        disabled
                        title="Document creation will be connected later"
                    >
                        <Plus size={16} />
                        New Document
                    </button>
                )} */}
            </div>

            {/* STATISTICS */}
            <div className="df-overview-stats">
                <article className="df-overview-stat">
                    <div className="df-overview-stat-label">
                        <Files size={18} />
                        <span>Documents</span>
                    </div>
                    <strong>{documentCount ?? "—"}</strong>
                </article>

                <article className="df-overview-stat">
                    <div className="df-overview-stat-label">
                        <UsersRound size={18} />
                        <span>Members</span>
                    </div>
                    <strong>{memberCount ?? "—"}</strong>
                </article>

                <article className="df-overview-stat">
                    <div className="df-overview-stat-label">
                        <ShieldCheck size={18} />
                        <span>Your role</span>
                    </div>
                    <strong className="df-overview-role">
                        {role ? role.toLowerCase() : "—"}
                    </strong>
                </article>
            </div>
        </section>
    );
}
