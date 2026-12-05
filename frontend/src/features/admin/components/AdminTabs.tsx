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
      className="flex items-center gap-[30px] w-full mb-5
            border-b border-[#26303D]
            overflow-x-auto
            [scrollbar-width:none] [&::-wekit-scrollbar]:hidden
            "
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={activeTab === tab.id}
          onClick={() => onTabChange(tab.id)}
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
