import { useEffect, useState, type FormEvent } from "react";
import { Trash2, AlertTriangle } from "lucide-react";
import { WorkspaceIconGraphic } from "./WorkspaceIcon";
import "./WorkspaceSettings.css";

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
    onRename : (name: string) => Promise<void>;
    onDelete : () => Promise<void>;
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
    onDelete }: Props) {
        const [name, setName] = useState<string>("");
        const [error, setError] = useState("");
        const [message, setMessage] = useState("");
        const [saving, setSaving] = useState(false);

        const [confirmDelete, setConfirmDelete] = useState(false);
        const [confirmationName, setConfirmationName] = useState("");
        const[deleting, setDeleting] = useState(false);

        const isAdmin = currentUserRole === "ADMIN";

        useEffect(()=> {
            setName(workspace?.name ?? "");
            setConfirmationName("");
            setConfirmDelete(false);
        }, [workspace?.id]);

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if(!workspace || saving) return;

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
            setError(error instanceof Error ? error.message : "Failed to update workspace name.");
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(){
        if (!workspace || confirmationName !== workspace.name || deleting) return;

        setDeleting(true);
        setError("");

        try {
            await onDelete();
        } catch (error) {
            setError(error instanceof Error ? error.message : "Failed to delete workspace.");
        } finally {
            setDeleting(false);
        }
    }

    if (!workspace) {
        return <p>Loading workspace settings...</p>;
    }

    return (
        <section className="df-settings">
            <div className="df-settings-heading">
                <h2>Workspace Settings</h2> 
                <p>A few details  that keep your workspace organized.</p>
            </div>
            {/* GENERAL INFORMATION */}
            <section className="df-settings-card">
                <h3>General Information</h3>
                <dl className="df-settings-meta">
                    <dt>Workspace name</dt>
                    <dd>{workspace.name}</dd>


                    <dt>Workspace ID</dt>
                    <dd>{workspace.id}</dd>


                    <dt>Created</dt>
                    <dd>{formatDate(workspace.createdAt)}</dd>


                    <dt>Last updated</dt>
                    <dd>{formatDate(workspace.updatedAt)}</dd>
                </dl>
            </section>
            {/* WORKSPACE APPEARANCE */}
            {isAdmin && (
                <section className="df-settings-card">
                    <h3>Workspace Appearance</h3>
                    <div className="df-settings-appearance">
                        <div className="df-settings-icon">
                            <WorkspaceIconGraphic icon={workspace.icon} size={30} />
                        </div>
                        <div>
                            <strong>Workspace icon</strong>
                            <p>
                                The icon selected for this workspace.
                            </p>
                        </div>
                    </div>
                    {/* HERE AM GOING TO CONNECT WORKSPACE ICON TO PRISMA/API */}
                </section>
            )}
            {/* RENAME WORKSPACE */}
            {isAdmin && (
                <section className="df-settings-card">
                    <h3>Rename Workspace</h3>
                    <form onSubmit={handleSave}>
                        <label htmlFor="workspace-settings-name">
                            workspace name
                        </label>
                        <div className="df-settings-rename-row">
                            <input
                                id="df-settings-rename-row"
                                type="text"
                                value={name}
                                maxLength={50}
                                disabled={saving}
                                onChange={(event) => {
                                    setName(event.target.value);
                                    setError("");
                                    setMessage("");
                                }}
                            />
                            <button
                                type="submit"
                                className="df-settings-save"
                                disabled={
                                    saving ||
                                    !name.trim() ||
                                    name.trim() === workspace.name
                                }
                            >
                                {saving ? "Saving..." : "Save changes"}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* DANGER ZONE */}
            {isAdmin && (
                <section className="df-settings-danger">
                    <h3>
                        <AlertTriangle size={19} />
                        Danger Zone
                    </h3>
                    <p>
                        Deleting this workspace is permanent.
                        Make sure you have saved any important data.
                    </p>

                    {!confirmDelete ? (
                         <button
                            type="button"
                            className="df-settings-delete"
                            onClick={() => setConfirmDelete(true)}
                         >
                            <Trash2 size={17} />
                            Delete Workspace
                        </button>
                    ): (
                        <div className="df-settings-confirm">
                            <label htmlFor="delete-confirmation">
                                Type <strong>{workspace.name}</strong> to confirm
                            </label>

                            <input
                                id="delete-confirmation"
                                type="text"
                                value={confirmationName}
                                onChange={(event) => setConfirmationName(event.target.value)}
                            />
                            <div className="df-settings-confirm-actions">
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={()=> {
                                        setConfirmDelete(false);
                                        setConfirmationName("");
                                    }}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className="df-settings-delete"
                                    disabled={deleting || confirmationName !== workspace.name}
                                    onClick={()=> void handleDelete()}
                                >
                                    {deleting ? "Deleting..." : "Confirm Delete"}
                                </button>
                            </div>
                        </div>
                    )}
                </section>
            )}
            {!isAdmin && (
                <p className="df-settings-note">
                    Note: Only workspace admins can change settings or delete the workspace
                </p>
            )}

            {message && (
                <p className="df-settings-success" role="status">

                </p>
            )}

            {error && (
                <p className="df-settings-error" role="alert">
                    {error}
                </p>
            )}
        </section>
    );
}
