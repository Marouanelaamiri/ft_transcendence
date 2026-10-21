import { Link } from "react-router-dom";
import { WorkspaceIconGraphic } from "./WorkspaceIcon";
import "./WorkspaceCard.css";


type Workspace = {
    id: string;
    name: string;
    icon?: string | null;
    role: 'ADMIN' | 'EDITOR' | 'VIEWER';

    /// todo: later am going to connect those fields to the backend
    membersCount?: number;
    documentsCount?: number;
    membersInitials?: string[];

};

type workspaceProps = {
    workspace: Workspace;
}

export default function WorkspaceCard({ workspace }: workspaceProps) {

    /// todo : for next 

    const memberCount = workspace.membersCount ?? 100;
    const documentCount = workspace.documentsCount ?? 5;
    const memberInitials = workspace.membersInitials ?? ["IA", "ML", "JS", "AB"];

    const visibleMembers = memberInitials.slice(0, Math.min(memberCount, 3));
    const remaingMembers = Math.max(0, memberCount - visibleMembers.length);
    return (
        <Link to={`/workspace/${workspace.id}`} className="workspace-card" aria-label={`Open workspace ${workspace.name}`}>
          {/* workspace icon */}
          <div className="workspace-card-top">
             <div className="workspace-card-icon">
                <WorkspaceIconGraphic icon={workspace.icon} size={24} />
             </div>
          </div>

            {/* workspace name */}
          <h3 className="workspace-card-title" title={workspace.name}>
            {workspace.name}
          </h3>

            {/* member and document count */}
            <p className="workspace-card-meta">
                {memberCount} members
                <span> . </span>
                {documentCount} documents
            </p>

            {/* member avatars and user role */}
          <div className="workspace-card-bottom">
            <div
                className="workspace-avatar-card-bottom"
                aria-label={`${memberCount} workspace members`}
            >
                {visibleMembers.map((initials, index)=> (
                    <span
                        key={index}
                        className={`workspace-card-avatar workspace-card-avatar-${index + 1}`}
                    >{initials}</span>
                ))}

                {remaingMembers > 0 && (
                    <span className="workspace-card-avatar workspace-card-avatar-more">+{remaingMembers}</span>
                )}

            </div>
            <span className={`workspace-card-role workspace-card-role-${workspace.role.toLowerCase()}`}>
              {workspace.role}
            </span>
          </div>
        </Link>
    );
}