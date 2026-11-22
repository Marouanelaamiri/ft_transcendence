export type WorkspaceTab = "overview" | "documents" | "members" | "invitations" | "import-export" | "settings";

type WorkspaceTabsProps = {
    activeTab: WorkspaceTab;
    onTabChange: (tab: WorkspaceTab) => void;
}

const tabs : { id: WorkspaceTab, label: string }[] = [
    {id: "documents", label: "Documents"},
    {id: "members", label: "Members"},
    {id: "invitations", label: "Invitations"},
    {id: "settings", label: "Settings"},
];

export default function WorkspaceTabs({ activeTab, onTabChange }: WorkspaceTabsProps) {
    return (
        <nav className="flex items-center gap-[30px] w-full mb-5
            border-b border-[#26303D]
            overflow-x-auto
            [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
        " aria-label="Workspace sections">
            {tabs.map((tab)=> (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={()=> onTabChange(tab.id)}
                className={`
                    shrink-0 pt-3 pb-4
                    border-b-2 hover:text-[#A88AFF]
                    focus-visible:outline-2
                    focus-visible:outline-[#A88AFF]
                    ${
                    activeTab === tab.id 
                    ? "border-[#A88AFF] font-semibold text-[#A88AFF]"
                    : "border-transparent font-semibold text-[#C8D1E1]"
                    }
                `}
              >
                {tab.label}
              </button>  
            ))}
        </nav>
    );
}