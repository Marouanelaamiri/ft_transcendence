import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config/api';
import DashboardLayout from '../components/DashboardLayout';
import DashboardHeader from '../components/DashboardHeader';

type Workspace = {
    id: string,
    name: string,
    createdAt: string;
    updatedAt: string;
    role: 'ADMIN' | 'EDITOR' | 'VIEWER';
};

export default function WorkspaceDashboard() {
    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    const [workspacename, setWorkspaceName] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        fetch('${API_BASE_URL}/workspace')
            .then((response) => response.json())
            .then((data) => {
                console.log('workspaces from api:', data);
                setWorkspaces(data);
            })
            .catch((error) => {
                console.error('Failed to load workspace', error);
            });
    }, []);

    async function handleCreateWorkspace() {
        if (!workspacename.trim())
            return;

        const response = await fetch(
            `${API_BASE_URL}/workspace`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: workspacename,
                }),
            },
        );

        const data = await response.json();

        console.log('create workspace response: ', data);

        if (response.ok) {
            setWorkspaces((currentWorkspaces) => [
                ...currentWorkspaces,
                data,
            ]);
            setWorkspaceName('');
        }
    }

    a

    return (
        <DashboardLayout>
            <DashboardHeader title="My Workspaces"
                subtitle='Manage your workspaces and collaborate with your team'>
                <button onClick={handleCreateClick}>+ Create Wrokspace</button>
            </DashboardHeader>
            <div
                style={{
                    minHeight: '100vh',
                    padding: '40px',
                    boxSizing: 'border-box',
                    overflowY: 'auto',
                    backgroundColor: '#191919',
                }}
            >
                <div
                    style={{
                        maxWidth: '1200px',
                        margin: '0 auto',
                    }}
                >

                    <h1 style={{ color: 'white' }}>workspaces</h1>
                    <p style={{ color: 'white' }}>Select a workspace or create a new one</p>
                    <input
                        type="text"
                        placeholder="workspace name"
                        value={workspacename}
                        onChange={(event) => setWorkspaceName(event.target.value)}
                    />

                    <button onClick={handleCreateWorkspace}> Create Workspace</button>
                    <div>
                        {workspaces.map((workspace) => (
                            <div
                                key={workspace.id}
                                onClick={() => navigate(`/workspace/${workspace.id}`)}
                                style={{
                                    border: '1px solid #444',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    marginTop: '16px',
                                    backgroundColor: '#242424',
                                    width: "300px",
                                }}
                            >
                                <h2 style={{ color: 'white', marginTop: 0 }}>
                                    {workspace.name}
                                </h2>
                                <p style={{ color: '#aaa' }}>
                                    ID: {workspace.id}
                                </p>
                                <p style={{ color: '#aaa' }}>
                                    Created: {workspace.createdAt}
                                </p>

                                <p style={{ color: 'white', marginTop: 0 }}>role: {workspace.role}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}