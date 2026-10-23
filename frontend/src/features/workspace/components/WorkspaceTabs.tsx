import "./WorkspaceTabs.css";

export type WorkspaceTab = "overview" | "documents" | "members" | "invitations" | "import-export" | "settings";

type WorkspaceTabsProps = {
    activeTab: WorkspaceTab;
    onTabChange: (tab: WorkspaceTab) => void;
}

const tabs : { id: WorkspaceTab, label: string }[] = [
    // {id: "overview", label: "Overview"},
    {id: "documents", label: "Documents"},
    {id: "members", label: "Members"},
    {id: "invitations", label: "Invitations"},
    // {id: "import-export", label: "Import/Export"},
    {id: "settings", label: "Settings"},
];

export default function WorkspaceTabs({ activeTab, onTabChange }: WorkspaceTabsProps) {
    return (
        <nav className="df-workspace-tabs" aria-label="Workspace sections">
            {tabs.map((tab)=> (
              <button
                key={tab.id}
                type="button"
                className="df-workspace-tab"
                aria-pressed={activeTab === tab.id}
                onClick={()=> onTabChange(tab.id)}
              >
                {tab.label}
              </button>  
            ))}
        </nav>
    );
}