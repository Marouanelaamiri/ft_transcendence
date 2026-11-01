import { useRef, useState } from 'react';
import { Search, UserRoundPlus } from 'lucide-react';
import "./WorkspaceMembers.css";

type Role = "ADMIN" | "EDITOR" | "VIEWER";

type Member = {
    id: string;
    userId: string;
    role: Role;
    user: {
        id: string;
        email: string;
        avatarUrl?: string | null;
    };
};

type WorkspaceMembersProps = {
    members: Member[];
    currentUserId: string | undefined;
    currentUserRole?: Role;
    onInvite: () => void;
    onRoleChange: (userId: string, role: Role) => Promise<void>;
    onRemove: (userId: string) => Promise<void>;
};

export default function WorkspaceMembers({members, currentUserId, currentUserRole, onInvite, onRoleChange, onRemove}: WorkspaceMembersProps) {
    const [searchQuery, setSearchQuery] = useState("");

    const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);
    const [isRemoving, setIsRemoving] = useState(false);
    const [removeError, setRemoveError] = useState("");

    const removeDialogRef = useRef<HTMLDialogElement>(null);

    function openRemoveDialog(member: Member){
      setMemberToRemove(member);
      setRemoveError("");
      removeDialogRef.current?.showModal();
    }

    function closeRemoveDialog(){
       if (isRemoving) return;

       removeDialogRef.current?.close();
       setMemberToRemove(null);
    }

    async function handleRemoveMember(){
        if (!memberToRemove || isRemoving) return;

        setIsRemoving(true);
        setRemoveError("");

        try{
            await onRemove(memberToRemove.userId);
            closeRemoveDialog();
        }catch (error){
            setRemoveError(
              error instanceof Error
              ? error.message
              : "Failed to remove member."
            );
        } finally {
          setIsRemoving(false);
        }
    }

    const isAdmin = currentUserRole === "ADMIN";
    const filteredMembers = members.filter((member)=> member.user.email.toLowerCase().includes(searchQuery.toLowerCase()));

    return (
        <section className="df-members">
            {/* PAGE HEADER */}
            <div className="df-members-heading">
                <div>
                    <h2>
                        Members <span>{members.length}</span>
                    </h2>
                    <p>The peaple who make this workspace work.</p>
                </div>
                {isAdmin && (
                    <button
                        type="button"
                        className="df-members-invite"
                        onClick={onInvite}
                    >
                        <UserRoundPlus size={18} />
                        Invite Member
                    </button>
                )}
            </div>

            {/* SEARCH BAR */}
            <label className="df-members-search">
                <Search size={18} />
                <input 
                    type="search"
                    placeholder="Search members..."
                    aria-label="Search members"
                    value={searchQuery}
                    onChange={(event)=> setSearchQuery(event.target.value)}
                />
            </label>
            {/* MEMBERS TABLE */}
            <div className="df-members-table-container">
                <table className="df-members-table df-workspace-members-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Role</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredMembers.map((member)=> {
                            const isCurrentUser = member.userId === currentUserId;
                            const displayName =member.user.email.split("@")[0];
                            const initials = displayName.slice(0, 2).toUpperCase();
                            return (
                                <tr key={member.id}>
                                    <td>
                                        <div className="df-member-info">
                                             <div className="df-member-avatar">
                                                {initials}
                                             </div>
                                             <div className="df-member-details">
                                                <strong>
                                                    {displayName}
                                                    {isCurrentUser && " (You)"}
                                                </strong>
                                                <span>{member.user.email}</span>
                                             </div>
                                        </div>
                                    </td>
                                    
                                      {/* ROLE COLUMN */}
                                      <td>
                                        {isAdmin && !isCurrentUser ? (
                                          <select
                                            className="df-member-role-select"
                                            value={member.role}
                                            aria-label={`Change role for ${member.user.email}`}
                                            onChange={(event) =>
                                              void onRoleChange(
                                                member.userId,
                                                event.target.value as Role
                                              )
                                            }
                                          >
                                            <option value="ADMIN">ADMIN</option>
                                            <option value="EDITOR">EDITOR</option>
                                            <option value="VIEWER">VIEWER</option>
                                          </select>
                                        ) : (
                                          <span
                                            className={`df-member-role df-member-role-${member.role.toLowerCase()}`}
                                          >
                                            {member.role}
                                          </span>
                                        )}
                                      </td>

                                      {/* ACTIONS COLUMN */}
                                      <td className="df-member-action-cell">
                                        {isCurrentUser ? (
                                          <span className="df-member-own-account">
                                            Your account
                                          </span>
                                        ) : isAdmin ? (
                                          <button
                                            type="button"
                                            className="df-member-remove"
                                            onClick={() => openRemoveDialog(member)}
                                          >
                                            Remove
                                          </button>
                                        ) : (
                                          <span className="df-member-own-account">—</span>
                                        )}
                                      </td>

                                </tr>
                            );
                        })}
                    </tbody>
                </table> 
                {filteredMembers.length === 0 && (
                    <p className="df-member-no-empty">No matching members found.</p>
                )}
            </div>

            {/* ROLE SELECTOR */}
            <p className="df-members-permissions">
                Admins manage access. Editors can create and edit documents
                Viewers have read-only access.
            </p>


            <dialog
              ref={removeDialogRef}
              className="df-remove-member-dialog"
              aria-labelledby="df-remove-member-title"
              aria-describedby="df-remove-member-description"
              onClose={()=> setMemberToRemove(null)}
              onCancel={(event)=> {
                if (isRemoving) event.preventDefault();
              }}
            >
              <h2 id="df-remove-member-title">
                Remove member?
              </h2>
              <p id="df-remove-member-description">
                    <strong>{memberToRemove?.user.email}</strong> will lose access to this workspace and its documents.
              </p>
              {removeError && (
                <p className="df-remove-member-error" role="alert">
                    {removeError}
                </p>
              )}

              <div className="df-remove-member-actions">
                  <button
                    type="button"
                    className="df-remove-member-cancel"
                    disabled={isRemoving}
                    onClick={closeRemoveDialog}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="df-remove-member-confirm"
                    disabled={isRemoving}
                    onClick={()=> void handleRemoveMember()}
                  >
                      {isRemoving ? "Removing..." : "Remove"}
                  </button>
              </div>
            </dialog>
        </section>
    );
}