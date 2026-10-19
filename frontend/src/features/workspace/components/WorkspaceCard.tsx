import { Link } from "react-router-dom";
import "./WorkspaceCard.css";


type Workspace = {
    id: string;
    name: string;
    role: string;
    createdAt?: string;
};

type workspaceProps = {
    workspace: Workspace;
}

export default function WorkspaceCard({ workspace }: workspaceProps) {
    return (
        <Link to={`/workspace/${workspace.id}`} className="workspace-card" aria-label={`Open workspace ${workspace.name}`}>
          <div className="workspace-card-top">
            <span className="workspace-card-icon">📁</span>
            <span className="workspace-card-role">{workspace.role}</span>
          </div>

          <div>
            <h3>{workspace.name}</h3>
          </div>

          {/* <div className="workspace-card-bottom">
            <span>Open workspace</span>
            <span aria-hidden="true">↗</span>
          </div> */}
        </Link>
    );
}