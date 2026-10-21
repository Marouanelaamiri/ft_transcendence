import { useState, type FormEvent} from 'react';
import { Send } from 'lucide-react';
import "./WorkspaceInvitations.css";

type Role = "ADMIN" | "EDITOR" | "VIEWER";

type Invitation = {
    id: string;
    email: string;
    role: Role;
    status: "PENDING" | "ACCEPTED" | "REJECTED" | 'EXPIRED';
    token: string;
    expiresAt: string;
};

type porps = {
    pendingInvitations: Invitation[];
    inviteEmail: string;
    inviteRole: Role;
    inviteMessage: string;
    currentUserRole?: Role;
    onEmailChange: (email: string) => void;
    onRoleChange: (role: Role) => void;
    onInvite: () => Promise<void>;
    onCancel: (invitationId: string) => Promise<void>;
};

function formatExpiry(expiresAt: string): string {
    const minutes = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60));
    if (minutes <= 0)  return 'Expired';

    if (minutes >= 1440){
        const days = Math.floor(minutes / 1440);
        return `Expires in ${days} day${days > 1 ? "" : "s"}`;
    }
    if (minutes >= 60){
        const hours = Math.floor(minutes / 60);
        return `Expires in ${hours} hour${hours > 1 ? "" : "s"}`;
    }
    return `Expires in ${minutes} minutes`;
}

export default function WorkspaceInvitations({ 
    pendingInvitations,
    inviteEmail,
    inviteRole,
    inviteMessage,
    currentUserRole,
    onEmailChange,
    onRoleChange,
    onInvite,
    onCancel }: porps) { 
    
    const [isSending, setIsSending] = useState(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [actionError, setActionError] = useState("");

    const isAdmin = currentUserRole === "ADMIN";

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSending) return;

        setIsSending(true);
        setActionError("");

        try {
            await onInvite();
        } catch (error) {
            setActionError("Failed to send invitation.");
        } finally {
            setIsSending(false);
        }
    }

    async function handleCopy(invitation: Invitation) {
        const link = `${window.location.origin}/workspace/invitations/${invitation.token}/accept`;
        try {
            await navigator.clipboard.writeText(link);
            setCopiedId(invitation.id);
            setActionError("");
        }catch (error) {
            setActionError("Failed to copy invitation link.");
        }
    }

    if (!isAdmin) {
        return (
            <section className="df-invitation">
                <p className="df-invitation-empty">
                    Only workspace admins can manage invitations.
                </p>
            </section>
        );
    }

    return (
        <section className="df-invitation">
            {/* INVITATION FORM */}
            <div className="df-invitation-form-card">
                <h2>Invite a teammate</h2>
                <p>Give the right peaple access to this workspace.</p>
                <form onSubmit={handleSubmit}>
                    <div className="df-invitation-fields">
                        <label>
                            Email address
                            <input
                                type="email"
                                required
                                placeholder="teammate@example.com"
                                value={inviteEmail}
                                onChange={(event) => onEmailChange(event.target.value)}
                            />
                        </label>
                        <label>
                            Role
                            <select
                                value={inviteRole}
                                // disabled={!isSending}
                                onChange={(event) => onRoleChange(event.target.value as Role)}
                            >
                                <option value="VIEWER">Viewer</option>
                                <option value="EDITOR">Editor</option>
                                <option value="ADMIN">Admin</option>

                            </select>
                        </label>

                        <button
                            type="submit"
                            className="df-invitation-send"
                            disabled={isSending}
                        >
                            <Send size={17} />
                            {isSending ? "Sending..." : "Send Invitation"}
                        </button>
                    </div>
                </form>
                {inviteMessage && (
                    <p className="df-invitation-feedback" role="status">
                        {inviteMessage}
                    </p>
                )}
            </div>

            {/* PENDING INVITATIONS */}
            <div className="df-invitation-pending">
                <h2>
                    Pending Invitations{" "}
                    <span>{pendingInvitations.length}</span>
                </h2>
                <div className="df-invitation-table-wrapper">
                    <table className="df-invitation-table">
                        <thead>
                            <tr>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Expires</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pendingInvitations.map((invitation) => (
                                <tr key={invitation.id}>
                                    <td>
                                        <div className="df-invitation-email">
                                            <span>{invitation.email}</span>
                                            <span className="df-invitation-pending-badge">
                                                Pending
                                            </span>
                                        </div>
                                    </td>
                                    <td>
                                        <span
                                            className={`df-invitation-role df-invitation-role-${invitation.role.toLocaleLowerCase()}`}
                                        >
                                            {invitation.role}
                                        </span>
                                    </td>

                                    <td>{formatExpiry(invitation.expiresAt)}</td>
                                    <td>
                                        <div className="df-invitation-actions">
                                            <button
                                                type="button"
                                                onClick={() => void handleCopy(invitation)}
                                            >
                                                {copiedId === invitation.id ? "Copied!" : "Copy Link"}
                                            </button>
                                            <button
                                                type="button"
                                                className="df-invitation-cancel"
                                                onClick={() =>{
                                                    if (window.confirm("cancel this invitation?")) {
                                                        void onCancel(invitation.id);
                                                    }
                                                }}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {pendingInvitations.length === 0 && (
                        <p className="df-invitation-empty">
                            No pending invitations.
                        </p>
                    )}
                </div>
                {actionError && (
                    <p className="df-invitation-error" role="alert">
                        {actionError}
                    </p>
                )}
            </div>
        </section>
    );
}