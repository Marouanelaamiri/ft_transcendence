import { Folder } from "lucide-react";

export const WORKSPACE_ICONS = [
    {id: "folder", label: "Folder", emoji: "📁"},
    {id: "rocket", label: "Rocket", emoji: "🚀"},
    {id: "art", label: "Art", emoji: "🎨"},
    {id: "chart", label: "Chart", emoji: "📊"},
    {id: "code", label: "Code", emoji: "💻"},
    {id: "search", label: "Search", emoji: "🔍"},
    {id: "sprout", label: "Sprout", emoji: "🌱"},
    {id: "idea", label: "Idea", emoji: "💡"},
    {id: "books", label: "Books", emoji: "📚"},
    {id: "case", label: "Case", emoji: "💼"},
    {id: "globe", label: "Globe", emoji: "🌐"},
    {id: "star", label: "Star", emoji: "⭐"},
    {id: "target", label: "Target", emoji: "🎯"},
    {id: "heart", label: "Heart", emoji: "❤️"},
    {id: "coffee", label: "Coffee", emoji: "☕"},
    {id: "puzzle", label: "Puzzle", emoji: "🧩"}, 
] as const;

export type WorkspaceIconId = (typeof WORKSPACE_ICONS)[number]["id"];

type props = {
    icon?: string | null;
    size?: number;
}

export function WorkspaceIconGraphic({ icon, size = 24 }: props) {
    const selected = WORKSPACE_ICONS.find((item)=> item.id === icon) ??  WORKSPACE_ICONS[0];  
    if (selected.id === "folder") {
        return <Folder size={size} aria-hidden="true"/>;
    }

    return (
        <span
            aria-hidden="true"
            style={{ fontSize: size, lineHeight: 1 }}
        >
            {selected.emoji}
        </span>
    );
}