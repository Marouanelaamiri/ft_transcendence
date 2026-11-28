
import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Search, X, FolderOpen } from "lucide-react";

import { API_BASE_URL } from "../config/api";
import { useAuth } from "../../../context/AuthContext";
import WorkspaceCard from "../components/WorkspaceCard";
import {
  WORKSPACE_ICONS,
  WorkspaceIconGraphic,
  type WorkspaceIconId,
} from "../components/WorkspaceIcon";

type Workspace = {
  id: string;
  name: string;
  icon?: string | null;
  createdAt: string;
  updatedAt: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
  membersCount: number;
  documentsCount: number;
  memberInitials: string[];
};

type SortOption = "newest" | "oldest" | "name";

const primaryButton =
  "flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50 cursor-pointer";

const secondaryButton =
  "rounded-lg border border-gray-600 px-4 py-3 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-50 cursor-pointer";

export default function WorkspaceDashboard() {
  const { accessToken } = useAuth();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const [name, setName] = useState("");
  const [icon, setIcon] = useState<WorkspaceIconId>("folder");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  // 1. Load workspaces
  const loadWorkspaces = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }
    console.log("access token is :", accessToken);

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/workspace`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) throw new Error("Failed to load workspaces");

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid workspaces response");
      }

      setWorkspaces(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  // 2. Open create dialog
  function openDialog() {
    setName("");
    setIcon("folder");
    setCreateError("");
    dialogRef.current?.showModal();
  }

  // 3. Create workspace
  async function createWorkspace() {
    if (creating) return;

    if (!name.trim()) {
      setCreateError("Workspace name is required");
      return;
    }

    setCreating(true);
    setCreateError("");

    try {
      const response = await fetch(`${API_BASE_URL}/workspace`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          icon,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Failed to create workspace"
        );
      }

      dialogRef.current?.close();
      await loadWorkspaces();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setCreating(false);
    }
  }

  // 4. Search and sort
  const filteredWorkspaces = workspaces
    .filter((workspace) =>
      workspace.name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);

      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();

      return sortBy === "oldest" ? dateA - dateB : dateB - dateA;
    });

  const adminCount = workspaces.filter((w) => w.role === "ADMIN").length;
  const editorCount = workspaces.filter((w) => w.role === "EDITOR").length;

  return (
    <div className="w-full text-white">

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Workspaces</h1>
          <p className="mt-2 text-sm text-gray-400">
            Organize your documents and collaborate with your team.
          </p>
        </div>

        <button className={primaryButton} onClick={openDialog}>
          <Plus size={18} />
          Create Workspace
        </button>
      </div>

      {/* SEARCH AND SORT */}
      <div className="mb-6 flex flex-wrap gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-gray-700 bg-[#192029] px-4">
          <Search size={18} className="shrink-0 text-gray-400" />
          <input
            type="search"
            placeholder="Search workspaces..."
            aria-label="Search workspaces"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent py-3 text-sm outline-none"
          />
        </div>

        <select
          value={sortBy}
          aria-label="Sort workspaces"
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="rounded-lg border border-gray-700 bg-[#192029] px-4 text-sm"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="name">Name</option>
        </select>
      </div>

      {/* WORKSPACES */}
      {loading ? (
        <p className="py-10 text-center text-gray-400">
          Loading workspaces...
        </p>
      ) : error ? (
        <div className="rounded-xl border border-gray-700 p-10 text-center">
          <p className="mb-4 text-red-400" role="alert">{error}</p>
          <button className={primaryButton + " mx-auto"} onClick={() => void loadWorkspaces()}>
            Try again
          </button>
        </div>
      ) : workspaces.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-gray-700 p-10 text-center">
          <FolderOpen size={32} className="text-violet-400" />
          <h2 className="text-lg font-semibold">Your next project starts here</h2>
          <p className="text-sm text-gray-400">
            Create a workspace and invite your team.
          </p>
          <button className={primaryButton} onClick={openDialog}>
            Create Workspace
          </button>
        </div>
      ) : filteredWorkspaces.length === 0 ? (
        <div className="rounded-xl border border-gray-700 p-10 text-center">
          <p className="mb-4 text-gray-400">No matching workspaces</p>
          <button className={secondaryButton} onClick={() => setSearch("")}>
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filteredWorkspaces.map((workspace) => (
            <WorkspaceCard key={workspace.id} workspace={workspace} />
          ))}
        </div>
      )}

      {/* SUMMARY */}
      {!loading && !error && (
        <p className="mt-6 text-sm text-gray-400">
          {workspaces.length} workspaces · {adminCount} admin · {editorCount} editor
        </p>
      )}

      {/* CREATE WORKSPACE DIALOG */}
      <dialog
        ref={dialogRef}
        aria-labelledby="create-workspace-title"
        onCancel={(e) => {
          if (creating) e.preventDefault();
        }}
        className="m-auto w-full max-w-md rounded-2xl border border-gray-700 bg-[#151D26] p-6 text-white backdrop:bg-black/70"
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 id="create-workspace-title" className="text-xl font-semibold">
            Create Workspace
          </h2>

          <button
            type="button"
            disabled={creating}
            aria-label="Close dialog"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={20} />
          </button>
        </div>

        <p className="mb-6 text-sm text-gray-400">
          A shared home for your documents and your team.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void createWorkspace();
          }}
        >
          {/* WORKSPACE ICON */}
          <label className="mb-3 block text-sm font-medium">
            Workspace icon
          </label>

          <div className="mb-4 grid grid-cols-5 gap-3">
            {WORKSPACE_ICONS.map((option) => (
              <button
                key={option.id}
                type="button"
                title={option.label}
                aria-label={option.label}
                aria-pressed={icon === option.id}
                disabled={creating}
                onClick={() => setIcon(option.id)}
                className={`flex items-center justify-center rounded-lg border p-3 ${
                  icon === option.id
                    ? "border-violet-500 bg-violet-900"
                    : "border-gray-700 bg-[#192029]"
                }`}
              >
                <WorkspaceIconGraphic icon={option.id} size={24} />
              </button>
            ))}
          </div>

          {/* WORKSPACE NAME */}
          <label htmlFor="workspace-name" className="mb-2 block text-sm">
            Workspace name
          </label>

          <input
            id="workspace-name"
            type="text"
            placeholder="Enter workspace name"
            value={name}
            maxLength={100}
            disabled={creating}
            onChange={(e) => {
              setName(e.target.value);
              setCreateError("");
            }}
            className="mb-4 w-full rounded-lg border border-gray-700 bg-[#192029] p-3 text-sm outline-none focus:border-violet-500"
          />

          {createError && (
            <p className="mb-4 text-sm text-red-400" role="alert">
              {createError}
            </p>
          )}

          {/* ACTIONS */}
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              className={secondaryButton}
              disabled={creating}
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={primaryButton}
              disabled={creating}
            >
              {creating ? "Creating..." : "Create Workspace"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
