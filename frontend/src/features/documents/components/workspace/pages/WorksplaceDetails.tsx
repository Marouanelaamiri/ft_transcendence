import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';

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

export default function WorkspaceDetails() {
    const { id } = useParams();

    const [workspace, setWorkspaces] = useState<workspace | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<'ADMIN' | 'EDITOR' | 'ViEWER'>('VIEWER');
    const [inviteMessage, setInviteMessage] = useState('');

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

    async function handleInviteMember(){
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

        if (response.ok){
            setInviteMessage("invitation sent successfully");
            setInviteEmail('');
            setInviteRole('VIEWER');
        }else {
            setInviteMessage(data.message || "failed to send invitation");
        }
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
                </div>
            )}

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
            </div>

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
                    </div>
                ))}
            </div>
        </div>
    );
}