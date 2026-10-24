import { Link } from "react-router-dom";
import { WorkspaceIconGraphic } from "./WorkspaceIcon";
import "./WorkspaceCard.css";


type Workspace = {
    id: string;
    name: string;
    icon?: string | null;
    role: 'ADMIN' | 'EDITOR' | 'VIEWER';

    /// todo: later am going to connect those fields to the backend
    membersCount: number;
    documentsCount: number;
    memberInitials: string[];

};

type workspaceProps = {
    workspace: Workspace;
}

export default function WorkspaceCard({ workspace }: workspaceProps) {

    /// todo : for next 

    console.log("workspace cards debug", {
        name: workspace.name,
        membersCount: workspace.membersCount,
        documentsCount: workspace.documentsCount,
        memberInitials: workspace.memberInitials,
    });
    const memberCount = workspace.membersCount;
    const documentCount = workspace.documentsCount ;
    const memberInitials = Array.isArray(workspace.memberInitials) ? workspace.memberInitials : [];

    const visibleMembers = memberInitials.slice(0, Math.min(memberCount, 3));
    const remaingMembers = Math.max(0, memberCount - visibleMembers.length);

     console.log("workspaces loadedsssss: ", JSON.stringify(workspace, null, 2));

    return (
        <Link 
            to={`/workspace/${workspace.id}`}
            className="workspace-card"
            aria-label={`Open workspace ${workspace.name}`}
            state={{
                membersCount: memberCount,
                documentsCount: documentCount,
                memberInitials: memberInitials,
            }}
            >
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
                // className="workspace-avatar-card-bottom"
                className="workspace-card-avatar-stack"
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