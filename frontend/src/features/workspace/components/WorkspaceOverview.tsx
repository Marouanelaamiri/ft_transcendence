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
    documentCount: number;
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

            {/* RECENT CONTENT */}
            <div className="df-overview-bottom">
                <section className="df-overview-documents">
                    <div className="df-overview-section-heading">
                        <h2>Recent Documents</h2>
                        <button
                            type="button"
                            className="df-overview-view-all"
                            onClick={onOpenDocuments}
                        >
                            View All
                            <ArrowRight size={17} />
                        </button>
                    </div>
                    {/* Recent documents will be displayed here {maroune task} */}
                    <div className="df-overview-documents-empty">
                        <FolderOpen size={22} />
                        <h3>Nothing here yet</h3>
                        <p>
                            Recent documents will appear here.
                            once connected.
                        </p>
                    </div>
                </section>
                {/* RECENT ACTIVITY */}
                <section className="df-overview-activity">
                    <h2>Recent activity</h2>
                    {/* worksapce activity will be displayed here {maroune task} */}
                    <p> 
                        Workspace activity will appear here
                        once connected.
                    </p>
                </section>
            </div>
        </section>
    );
}
