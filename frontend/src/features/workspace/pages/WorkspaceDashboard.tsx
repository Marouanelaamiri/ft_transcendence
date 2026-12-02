import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Search, X, FolderOpen, CircleAlert } from "lucide-react";
import {
  getWorkspaces,
  createWorkspace,
} from "../services/workspaceServices";


import { useAuth } from "../../../context/AuthContext";
import WorkspaceCard from "../components/WorkspaceCard";
import {
  WORKSPACE_ICONS,
  WorkspaceIconGraphic,
  type WorkspaceIconId,
} from "../components/WorkspaceIcon";
import { WorkspaceListItem } from "../types/workspaces.types";


const primaryButton =
  "flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50 cursor-pointer";

const secondaryButton =
  "rounded-lg border border-gray-600 px-4 py-3 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-50 cursor-pointer";

export default function WorkspaceDashboard() {
  const { isAuthenticated } = useAuth();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [name, setName] = useState("");
  const [icon, setIcon] = useState<WorkspaceIconId>("folder");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);

  // 1. Load workspaces
 const loadWorkspaces = useCallback(async () => {
  if (!isAuthenticated) {
    setWorkspaces([]);
    setLoading(false);
    return;
  }

  setLoading(true);
  setError("");

  try {
    const data = await getWorkspaces();
    setWorkspaces(data);
    setAccessDenied(false);
  } catch (err) {
      const message = err instanceof Error
        ? err.message
        : "Something went wrong"

      if (message === "Account access denied"){
        setAccessDenied(true);
        dialogRef.current?.close();
      }

      setError(message);
  } finally {
    setLoading(false);
  }
}, [isAuthenticated]);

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
  async function handleCreateWorkspace() {
  if (creating) return;

  if (!name.trim()) {
    setCreateError("Workspace name is required");
    return;
  }

  setCreating(true);
  setCreateError("");

  try {
    await createWorkspace(name.trim(), icon);

    dialogRef.current?.close();

    await loadWorkspaces();
  } catch (err) {
    await loadWorkspaces();
    setCreateError(
      err instanceof Error
        ? err.message
        : "Something went wrong"
    );
  } finally {
    setCreating(false);
  }
}

  // 4. Search and sort
  const filteredWorkspaces = workspaces.filter((workspace) =>
      workspace.name.toLowerCase().includes(search.toLowerCase()),
    )
  const adminCount = workspaces.filter((w) => w.role === "ADMIN").length;
  const editorCount = workspaces.filter((w) => w.role === "EDITOR").length;

  if (accessDenied) {
  return (
    <div className="flex min-h-[400px] flex-col
      items-center justify-center gap-4 text-center">

      <div className="flex size-20 items-center
        justify-center rounded-full bg-[#FCA5A5]/10">

        <CircleAlert
          size={36}
          className="text-[#FCA5A5]"
        />
      </div>

      <h1 className="text-2xl font-semibold text-[#C8D1E1]">
        Access denied
      </h1>

      <p className="text-sm text-[#8B95A7]">
        You no longer have permission to access your workspaces.
      </p>
    </div>
  );
}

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
      </div>

      {/* WORKSPACES */}
      {loading ? (
        <p className="py-10 text-center text-gray-400">Loading workspaces...</p>
      ) : error ? (
        <div className="rounded-xl border border-gray-700 p-10 text-center">
          <p className="mb-4 text-red-400" role="alert">
            {error}
          </p>
          <button
            className={primaryButton + " mx-auto"}
            onClick={() => void loadWorkspaces()}
          >
            Try again
          </button>
        </div>
      ) : workspaces.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-gray-700 p-10 text-center">
          <FolderOpen size={32} className="text-violet-400" />
          <h2 className="text-lg font-semibold">
            Your next project starts here
          </h2>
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
          {workspaces.length} workspaces · {adminCount} admin · {editorCount}{" "}
          editor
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
            void handleCreateWorkspace();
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
            maxLength={50}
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

            <button type="submit" className={primaryButton} disabled={creating}>
              {creating ? "Creating..." : "Create Workspace"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
