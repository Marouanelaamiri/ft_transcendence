export type WorkspaceTab = "documents" | "members" | "invitations" | "settings";

type WorkspaceTabsProps = {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
};

const tabs: { id: WorkspaceTab; label: string }[] = [
  { id: "documents", label: "Documents" },
  { id: "members", label: "Members" },
  { id: "invitations", label: "Invitations" },
  { id: "settings", label: "Settings" },
];

export default function WorkspaceTabs({
  activeTab,
  onTabChange,
}: WorkspaceTabsProps) {
  return (
    <nav
      aria-label="Workspace sections"
      className="
        mb-6 flex items-center gap-6
        overflow-x-auto
        border-b border-[#26303D]
      "
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={activeTab === tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`
            flex shrink-0 items-center gap-2
            whitespace-nowrap border-b-2
            px-1 pb-3 pt-2
            text-[13px] font-medium
            transition-colors cursor-pointer

            ${
              activeTab === tab.id
                ? "border-[#8050FF] text-[#C6B2FF]"
                : "border-transparent text-[#ABB7C9] hover:text-[#F2F3F7]"
            }
          `}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
