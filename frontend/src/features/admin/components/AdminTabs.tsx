import type { AdminTab } from "../types/admin.types";

type AdminTabsProps = {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
};

const tabs: { id: AdminTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "workspaces", label: "Workspaces" },
  { id: "audit-logs", label: "Audit Logs" },
];

export default function AdminTabs({ activeTab, onTabChange }: AdminTabsProps) {
  return (
    <nav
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
