import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Button from '../../../../../components/ui/Button';

type workspace = {
    id: string,
    name: string,
    createdAt: string;
    updatedAt: string;
};

type Member = {
    id: string;
    role: 'ADMIN' | 'EDITOR' | 'VIEWER';
    userId: string;
    orgId: string;
    user: {
        id: string;
        email: string;
        avatarUrl: string;
    };
};

type invitations = {
    id: string;
    email: string;
    role: 'ADMIN' | 'EDITOR' | 'VIEWER';
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
    token: string;
    expiresAt: string;
    createdAt: string;
    orgId: string;
};

export default function WorkspaceDetails() {
    const { id } = useParams();

    const [workspace, setWorkspaces] = useState<workspace | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<'ADMIN' | 'EDITOR' | 'ViEWER'>('VIEWER');
    const [inviteMessage, setInviteMessage] = useState('');
    const [newWorkspaceName, setNewWorkspaceName] = useState('');
    const [copyMessage, setCopyMessage] = useState('');
    const [pendingInvitations, setPendingInvitations] = useState<invitations[]>([]);
    const navigate = useNavigate();

    const [inviteLink, setInviteLink] = useState('');

    const currentUserId = 'user-1';

    const currentMember = members.find(
        (member) => member.userId === currentUserId,
    );

    const currentUserRole = currentMember?.role;

    console.log("current user role: ", currentUserRole);

    useEffect(() => {
        if (!id)
            return;

        fetch((`http://localhost:3000/workspace/${id}`))
            .then((response) => response.json())
            .then((data) => { setWorkspaces(data) })
            .catch((error) => {
                console.error('failed to load wordspace:', error);
            });
    }, [id]);

    useEffect(() => {
        if (!id)
            return;

        fetch(`http://localhost:3000/workspace/${id}/members`)
            .then((response) => response.json())
            .then((data) => {
                console.log('members from api:', data);
                setMembers(data)
            })
            .catch((error) => {
                console.error('failed to load memebers:', error);
            });
    }, [id]);

    useEffect(() => {
        if (!id || currentUserRole !== 'ADMIN')
            return;

        fetch(
            `http://localhost:3000/workspace/${id}/invitations`
        ).then((response) => response.json())
            .then((data) => {
                console.log("Pending invitations: ", data);
                setPendingInvitations(data);
            })
            .catch((error) => {
                console.error("failed to load pending invitations:",
                    error,
                );
            });
    }, [id, currentUserRole]);

    async function handleRoleChange(userId: string, role: 'ADMIN' | 'EDITOR' | 'VIEWER') {
        if (!id)
            return;
        const response = await fetch(
            `http://localhost:3000/workspace/${id}/members/${userId}/role`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ role }),
            },
        );

        const updateMember = await response.json();
        console.log('updated member:', updateMember);

        if (updateMember.ok) {
            setMembers((currentMembers) =>
                currentMembers.map((member) =>
                    member.userId === userId ? {
                        ...member,
                        role: updateMember.role,
                    }
                        : member,
                ),
            );
        }
    }

    async function handleRemoveMember(userId: string) {
        if (!id)
            return;

        const response = await fetch(
            `http://localhost:3000/workspace/${id}/memebers/${userId}`,
            {
                method: 'DELETE',
            },
        );
        const data = await response.json();

        console.log('remove memeber response: ', data);
        if (response.ok) {
            setMembers((currentMember) => currentMember.filter((member) => member.userId !== userId));
        }
    }

    async function handleInviteMember() {
        if (!id || !inviteEmail)
            return;

        const response = await fetch(
            `http://localhost:3000/workspace/${id}/invitations`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: inviteEmail,
                    role: inviteRole,
                }),
            },
        );
        const data = await response.json();
        console.log("invitation reponse:", data);

        if (response.ok) {
            setInviteMessage("invitation sent successfully");
            const link = `${window.location.origin}/workspace/invitations/${data.token}/accept`;
            setInviteLink(link);

            setPendingInvitations((currentInvitations) => [
                data,
                ...currentInvitations,
            ]);

            setInviteEmail('');
            setInviteRole('VIEWER');
        } else {
            setInviteMessage(data.message || "failed to send invitation");
        }
    }

    async function handleUpdateWorkspace() {
        if (!id || !newWorkspaceName.trim())
            return;

        const response = await fetch(
            `http://localhost:3000/workspace/${id}`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: newWorkspaceName,
                }),
            },
        );

        const data = await response.json();
        console.log("update workspace response: ", data);

        if (response.ok) {
            setWorkspaces(data);
            setNewWorkspaceName('');
        }
    }


    async function handleDeleteWorkspace() {
        if (!id)
            return;

        const response = await fetch(
            `http://localhost:3000/workspace/${id}`,
            {
                method: "DELETE",
            }
        );
        const data = response.json();

        console.log("delete workspace response: ", data);
        if (response.ok) {
            navigate('/workspace');
        }
    }

    async function handleCancelInvitation(invitaionId: string) {
        if (!id)
            return;

        const response = await fetch(
            `http://localhost:3000/workspace/${id}/invitaions/${invitaionId}`,
            {
                method: 'DELETE',
            },
        );

        const data = response.json();
        console.log("cancel invitation response : ", data);
        if (response.ok) {
            setPendingInvitations((currentInvitations) =>
                currentInvitations.filter(
                    (invitation) => invitation.id !== invitaionId,
                ),
            );
        }
    }


    function getTimeRemaining(expiresAt: string) {
        const expires = new Date(expiresAt).getTime();
        const now = Date.now();

        const difference = expires - now;

        if (difference <= 0) {
            return 'Expired';
        }

        const hours = Math.floor(difference / (1000 * 60 * 60));

        const minutes = Math.floor(
            (difference % (1000 * 60 * 60)) / (1000 * 60),
        );

        return `${hours}h${minutes}m remaining`;
    }

    return (
        <div>
            <h1 style={{ color: 'white' }}>workspace details</h1>

            {!workspace ? (
                <p style={{ color: 'white' }}> Loading workspace...</p>
            ) : (
                <div>
                    <h2 style={{ color: 'white' }}> {workspace.name} </h2>

                    <p style={{ color: '#aaa' }}> Workspace ID: {workspace.id}</p>

                    {currentUserRole === 'ADMIN' && (
                        <div style={{ marginTop: '16px' }}>

                            <input
                                type="text"
                                placeholder="New workspace name"
                                value={newWorkspaceName}
                                onChange={(event) => setNewWorkspaceName(event.target.value)}
                            />

                            <button
                                onClick={handleUpdateWorkspace}
                                style={{ marginLeft: '8px' }}
                            >Rename Workspace</button>

                            <button
                                onClick={handleDeleteWorkspace}
                                style={{ marginTop: '12px' }}
                            >Delete Workspace</button>

                        </div>
                    )}

                </div>
            )
            }
            {currentUserRole === 'ADMIN' && (

                <div
                    style={{
                        marginTop: '24px',
                        padding: '16px',
                        border: '1px solid #444',
                        backgroundColor: '#242424',
                    }}
                >
                    <h2 style={{ color: 'white' }}>Invite Member</h2>

                    <input
                        type="email"
                        placeholder="Member email"
                        value={inviteEmail}
                        onChange={(event) => setInviteEmail(event.target.value)}
                        style={{
                            padding: '8px',
                            marginRight: '10px'
                        }}
                    />

                    <select
                        value={inviteRole}
                        onChange={(event) => setInviteRole(
                            event.target.value as 'ADMIN' | 'EDITOR' | 'VIEWER',
                        )}
                    >
                        <option value="ADMIN">ADMIN</option>
                        <option value="EDITOR">EDITOR</option>
                        <option value="VIEWER">VIEWER</option>
                    </select>

                    <button onClick={handleInviteMember}>Invite</button>
                    {inviteMessage && (
                        <p style={{ color: 'white', marginTop: '10px' }}>{inviteMessage}</p>
                    )}

                    {inviteLink && (
                        <div style={{ marginTop: '10px' }}>
                            <p style={{ color: 'white' }}> Invitation link</p>
                            <p style={{ color: '#aaa' }}>{inviteLink}</p>

                            <button onClick={async () => {
                                await navigator.clipboard.writeText(inviteLink);
                                setCopyMessage('Copied');

                                setTimeout(() => {
                                    setCopyMessage('');
                                }, 2000);
                            }}>copy invitation link</button>

                            {copyMessage && (
                                <p style={{ color: 'white', marginTop: '8px' }}>{copyMessage}</p>
                            )}
                        </div>
                    )}
                </div>
            )}

            <h2 style={{ color: 'white' }}>Members</h2>
            <div>
                {members.map((member) => (
                    <div
                        key={member.id}
                        style={{
                            border: '1px solid #444',
                            borderRadius: '10px',
                            padding: '12px',
                            marginTop: '10px',
                            backgroundColor: '#242424'
                        }}
                    >
                        <p style={{ color: 'white', margin: 0 }}>{member.user.email}</p>

                        {currentUserRole !== 'ADMIN' && (
                            <p style={{ color: '#aaa' }}> Role: {member.role} </p>
                        )}

                        {currentUserRole === 'ADMIN' && (
                            <>
                                <label style={{ color: "#aaa" }}>
                                    Role:{' '}

                                    <select
                                        value={member.role}
                                        onChange={(event) => handleRoleChange(
                                            member.userId,
                                            event.target.value as 'ADMIN' | 'EDITOR' | 'VIEWER',
                                        )}
                                        style={{
                                            padding: '6px',
                                            marginLeft: '8px',
                                        }}
                                    >
                                        <option value="ADMIN">ADMIN</option>
                                        <option value="EDITOR">EDITOR</option>
                                        <option value="VIEWER">VIEWER</option>
                                    </select>
                                </label>

                                <button
                                    onClick={() => handleRemoveMember(member.userId)}
                                    style={{
                                        marginTop: '10px',
                                        padding: '6px 10px',
                                        cursor: 'pointer',
                                    }}
                                >Remove Member</button>
                            </>
                        )}
                    </div>
                ))}


            </div>

            {currentUserRole === 'ADMIN' && (
                <div style={{ marginTop: '24px' }}>
                    <h2 style={{ color: 'white' }}>Pending invitations</h2>
                    {pendingInvitations.length === 0 ? (
                        <p style={{ color: '#aaa' }}>No pending invitaions</p>
                    ) : (
                        pendingInvitations.map((invitation) => (
                            <div
                                key={invitation.id}
                                style={{
                                    border: '1px solid #444',
                                    borderRadius: '10px',
                                    padding: '12px',
                                    marginTop: '10px',
                                    backgroudnColor: '#242424',
                                }}
                            >
                                <p style={{ color: 'white' }}>{invitation.email}</p>
                                <p style={{ color: 'white' }}>{invitation.role}</p>
                                <p style={{ color: '#aaa' }}>Expires: {new Date(invitation.expiresAt).toLocaleString()}</p>
                                <p style={{ color: '#aaa' }}>{getTimeRemaining(invitation.expiresAt)}</p>

                                <button
                                    onClick={async () => {
                                        const link = `${window.location.origin}/workspace/invitations/${invitation.token}/accept`;
                                        await navigator.clipboard.writeText(link);
                                    }}
                                >copy invitaion link</button>

                                <button
                                    onClick={() => handleCancelInvitation(invitation.id)}
                                    style={{ marginLeft: '8px' }}
                                >cancel Invitation</button>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div >
    );
}