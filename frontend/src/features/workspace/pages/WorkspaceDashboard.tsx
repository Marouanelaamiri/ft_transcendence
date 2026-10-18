import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config/api';
import DashboardLayout from '../components/DashboardLayout';
import DashboardHeader from '../components/DashboardHeader';
import WorkspaceCard from '../components/WorkspaceCard';

import StatsCard from '../components/StatsCard';

import './WorkspaceDashboard.css';

type Workspace = {
    id: string,
    name: string,
    createdAt: string;
    updatedAt: string;
    role: 'ADMIN' | 'EDITOR' | 'VIEWER';
};

type SortOption ='newest' | 'oldest' | 'name';

export default function WorkspaceDashboard() {
    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    const [workspacename, setWorkspaceName] = useState('');

    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [isCreating, setIsCreating] = useState(false);
    const [createError, setCreateError] = useState("");

    const [searchQuery, setSearchQuery] = useState('');

    const [sortBy, setSortBy] = useState<SortOption>('newest');

    const navigate = useNavigate();

    useEffect(() => {
       async function loadWorkspaces(){
        try{
            setIsLoading(true);
            setLoadError("");
         const response = await fetch(`${API_BASE_URL}/workspace`);
         if (!response.ok){
            throw new Error('Failed to load workspaces');
         }

         const data = await response.json();
         setWorkspaces(data);
       }catch(error){
        setLoadError(error instanceof Error ? error.message : 'Something went wrong');
       }finally{
        setIsLoading(false);
       }
       }
       loadWorkspaces();
    }, []);

    async function handleCreateWorkspace() {
        const name = workspacename.trim();

        if (isCreating) return;

        if (!name){
            setCreateError('Workspace name cannot be empty');
            return;
        }
        setIsCreating(true);
        setCreateError('');


       try {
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

        if (!response.ok) {
            const message = Array.isArray(data.message) 
                ? data.message.join(', ')
                : data.message || 'Failed to create workspace';
            throw new Error(message);
        }
      
            setWorkspaces((currentWorkspaces) => [
                ...currentWorkspaces,
                data,
            ]);
            setWorkspaceName('');
            setCreateError('');
       }catch(error){
        setCreateError(error instanceof Error ? error.message : 'Something went wrong');
       }finally{
        setIsCreating(false);
       }
    }


    const  totalWorkspaces = workspaces.length;

    const adminWorkspaces = workspaces.filter((workspace)=> workspace.role === 'ADMIN').length;

    const editorWorkspaces = workspaces.filter((workspace)=> workspace.role === 'EDITOR').length;

    const filteredWrokspace = workspaces.filter((workspace)=> workspace.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const sortedWorkspaces = [...filteredWrokspace].sort((a, b)=> {
        if (sortBy === 'name'){
            return a.name.localeCompare(b.name);
        }

        if (sortBy === 'oldest'){
            return (
                new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );
        }

        return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    })

    return (
        <DashboardLayout>
            <DashboardHeader title="My Workspaces"
                subtitle='Manage your workspaces and collaborate with your team'>
            </DashboardHeader>
           <div style={{padding: '24px', width: '100%', boxSizing: 'border-box',}}>
                <div style={{maxWidth: '1200px', margin: '0 auto'}}>
                    {!isLoading && !loadError && (
                        <section className="dashboard-stats">
                            <StatsCard title="Total Workspaces" value={totalWorkspaces}  description="All your workspaces"/>
                            <StatsCard title="Admin Workspaces" value={adminWorkspaces}  description="Workspaces you manage"/>
                            <StatsCard title="Editor Workspaces" value={editorWorkspaces} description="Workspaces you can edit" />
                        </section>
                    )}

                   {/* Create Workspace Form */}
                   <section className="create-workspace">
                        <div className="create-workspace-header">
                            <h2>Create Workspace</h2>
                            <p>Give your team a place to collaborate and organize documents.</p>
                        </div>
                        <form 
                         className="create-workspace-field"
                            onSubmit={(event)=> {
                                event.preventDefault();
                                handleCreateWorkspace();
                            }}>
                                <input
                                    className="create-workspace-input"
                                    type="text"
                                    placeholder="Workspace Name"
                                    value={workspacename}
                                    maxLength={100}
                                    disabled={isCreating}
                                    onChange={(event)=> {
                                        setWorkspaceName(event.target.value);
                                        setCreateError('');
                                    }}
                                />

                                <button 
                                    className="create-workspace-button"
                                    type="submit"
                                    disabled={isCreating}
                                    >
                                       {isCreating ? 'Creating...' : 'Create Workspace'}
                                </button>
                        </form>

                        {createError && (<p className="create-workspace-error" role="alert" style={{color: '#e03131'}}>{createError}</p>)}
                   </section>
                     {/* Workspace List */}

                     <section>
                            <h2>My Workspaces</h2>

                            <div className="workspace-search">
                                <input
                                type="text"
                                placeholder="Search workspaces..."
                                value={searchQuery}
                                onChange={(event)=> setSearchQuery(event.target.value)}
                            />
                            </div>

                            <div className="workspace-sort">
                                <label htmlFor="workspace-sort">Sort by:</label>
                                <select id="workspace-sort" value={sortBy} onChange={(event)=> setSortBy(event.target.value)}>
                                    <option value="name">Name</option>
                                    <option value="oldest">Oldest</option>
                                    <option value="newest">Newest</option>
                                </select>

                            </div>

                            {isLoading ? (
                                <p>Loading workspaces...</p>
                                
                            ) : loadError ? (
                                <p className="workspace-error">{loadError}</p>
                            ): filteredWrokspace.length === 0 ? (
                                <div className="workspace-empty">
                                    <h3>No workspaces yet</h3>
                                     <p>Create your first workspace to get started.</p>
                                </div>
                            ): (
                               <div className="workspace-grid">
                                {sortedWorkspaces.map((workspace)=>(
                                    <WorkspaceCard key={workspace.id} workspace={workspace} />
                                ))}
                               </div> 
                            )
                        }
                     </section>
                </div>
           </div>
        </DashboardLayout>
    );
}
