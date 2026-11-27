import { useEffect, useState, type FormEvent } from "react";
import { Trash2, AlertTriangle } from "lucide-react";
import { WorkspaceIconGraphic } from "./WorkspaceIcon";

type Role = "ADMIN" | "EDITOR" | "VIEWER";

type Workspace = {
  id: string;
  name: string;
  icon?: string | null;
  createdAt: string;
  updatedAt: string;
};

type Props = {
  workspace: Workspace | null;
  currentUserRole?: Role;
  onRename: (name: string) => Promise<void>;
  onDelete: () => Promise<void>;
};

function formatDate(date: string): string {
  if (!date) return "—";
  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
}

export default function WorkspaceSettings({
  workspace,
  currentUserRole,
  onRename,
  onDelete,
}: Props) {
  const [name, setName] = useState<string>("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmationName, setConfirmationName] = useState("");
  const [deleting, setDeleting] = useState(false);

  const isAdmin = currentUserRole === "ADMIN";

  useEffect(() => {
    setName(workspace?.name ?? "");
    setConfirmationName("");
    setConfirmDelete(false);
  }, [workspace?.id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace || saving) return;

    const newName = name.trim();
    if (!newName) {
      setError("Workspace name cannot be empty.");
      return;
    }

    if (newName === workspace.name) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await onRename(newName);
      setMessage("Workspace name updated successfully.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Failed to update workspace name.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!workspace || confirmationName !== workspace.name || deleting) return;

    setDeleting(true);
    setError("");

    try {
      await onDelete();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Failed to delete workspace.",
      );
    } finally {
      setDeleting(false);
    }
  }

  if (!workspace) {
    return <p>Loading workspace settings...</p>;
  }

  return (
    <section className="w-full">
      <div className="mb-[22px]">
        <h2 className="mb-[16px] text-[21px]">Workspace Settings</h2>
        <p className="text-[13px] leading-[1.6] text-[#ABB7C9]">
          A few details that keep your workspace organized.
        </p>
      </div>
      {/* GENERAL INFORMATION */}
      <section className="bg-[#121A23] mb-5 p-6 rounded-[10px] border border-[#354151]">
        <h3 className="font-semibold mb-5 text-[17px]">General Information</h3>
        <dl className="grid grid-cols-[140px_minmax(0,1fr)] gap-4 text-[13px] max-[600px]:grid-cols-1 max-[600px]:gap-[6px]">
          <dt className="text-[#ABB7C9]">Workspace name</dt>
          <dd className="wrap-anywhere">{workspace.name}</dd>

          <dt className="text-[#ABB7C9]">Workspace ID</dt>
          <dd className="wrap-anywhere">{workspace.id}</dd>

          <dt className="text-[#ABB7C9]">Created</dt>
          <dd>{formatDate(workspace.createdAt)}</dd>

          <dt className="text-[#ABB7C9]">Last updated</dt>
          <dd>{formatDate(workspace.updatedAt)}</dd>
        </dl>
      </section>

      {/* WORKSPACE APPEARANCE */}
      {isAdmin && (
        <section className="mb-5 rounded-[10px] border border-[#354151] bg-[#121A23] p-6">
          <h3 className="mb-5 text-[17px] font-semibold">
            Workspace Appearance
          </h3>

          <div className="flex items-center gap-4">
            <div className="flex size-[60px] shrink-0 items-center justify-center rounded-[10px] bg-[#202936]">
              <WorkspaceIconGraphic icon={workspace.icon} size={30} />
            </div>

            <div>
              <strong className="mb-[5px] block text-[13px]">
                Workspace icon
              </strong>

              <p className="text-[13px] leading-[1.6] text-[#ABB7C9]">
                The icon selected for this workspace.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* RENAME WORKSPACE */}
      {isAdmin && (
        <section className="mb-5 rounded-[10px] border border-[#354151] bg-[#121A23] p-6">
          <h3 className="mb-5 text-[17px] font-semibold">Rename Workspace</h3>

          <form onSubmit={handleSave}>
            <label
              htmlFor="workspace-settings-name"
              className="mb-[10px] block text-[13px]"
            >
              Workspace name
            </label>

            <div className="flex items-center gap-3 max-[600px]:flex-col max-[600px]:items-stretch">
              <input
                id="workspace-settings-name"
                type="text"
                value={name}
                maxLength={50}
                disabled={saving}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                  setMessage("");
                }}
                className="
            h-11 w-full min-w-0 rounded-[7px]
            border border-[#354151] bg-[#192029]
            px-[14px] text-[13px] text-[#F2F3F7]
            disabled:opacity-45
          "
              />

              <button
                type="submit"
                disabled={
                  saving || !name.trim() || name.trim() === workspace.name
                }
                className="
            h-11 shrink-0 rounded-[7px]
            border border-[#7649FF]
            bg-linear-to-br from-[#8050FF] to-[#5932FF]
            px-[18px] font-semibold text-white
            cursor-pointer
            disabled:cursor-not-allowed disabled:opacity-45
          "
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>
      )}

      {isAdmin && (
        <section className="mt-6 rounded-[10px] border border-[#59303E] bg-[#22191F] p-6">
          <h3 className="mb-3 flex items-center gap-[10px] text-lg text-[#FF777C]">
            <AlertTriangle size={19} />
            Danger Zone
          </h3>

          <p className="mb-[18px] text-[13px] leading-[1.6] text-[#ABB7C9]">
            Deleting this workspace is permanent. Make sure you have saved any
            important data.
          </p>

          {!confirmDelete ? (
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-[7px] border border-[#FF777C] px-4 py-[11px] text-[#FF777C] cursor-pointer"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={17} />
              Delete Workspace
            </button>
          ) : (
            <div className="flex flex-col gap-[10px]">
              <label
                htmlFor="delete-confirmation"
                className="mb-[10px] block text-[13px]"
              >
                Type <strong>{workspace.name}</strong> to confirm
              </label>

              <input
                id="delete-confirmation"
                type="text"
                value={confirmationName}
                onChange={(event) => setConfirmationName(event.target.value)}
                className="h-11 w-full min-w-0 rounded-[7px] border border-[#354151] bg-[#192029] px-[14px] text-[13px] text-[#F2F3F7]"
              />

              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setConfirmDelete(false);
                    setConfirmationName("");
                  }}
                  className="rounded-[7px] border border-[#354151] bg-[#192029] px-4 py-[11px] text-[#F2F3F7] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={deleting || confirmationName !== workspace.name}
                  onClick={() => void handleDelete()}
                  className="inline-flex items-center justify-center gap-2 rounded-[7px] border border-[#FF777C] px-4 py-[11px] text-[#FF777C] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {!isAdmin && (
        <p className="text-[#ABB7C9]">
          Note: Only workspace admins can change settings or delete the
          workspace.
        </p>
      )}

      {message && (
        <p className="mt-[14px] text-[#8CDDB5]" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-[14px] text-[#FF777C]" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
