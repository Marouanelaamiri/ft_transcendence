import { useEffect, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react'; 
import { useNavigate } from 'react-router-dom';


import { API_BASE_URL } from '../config/api';
import DashboardLayout from '../components/DashboardLayout';
import WorkspaceCard from '../components/WorkspaceCard';
import { WorkspaceDetailsIconGraphic } from '../components/WorkspaceIconGraphic';
import { WORKSPACE_ICONS, WorkspaceIconGraphic, type WorkspaceIconId } from '../components/WorkspaceIcon';

import StatsCard from '../components/StatsCard';

import './WorkspaceDashboard.css';

type Workspace = {
    id: string,
    name: string,
    icon?:string | null;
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

    const [ isCreatedOpen, setIsCreatedOpen] = useState(false);
    const createWorkspaceRef = useRef<HTMLDialogElement>(null);

    const [selectedIcon, setSelectedIcon] = useState<WorkspaceIconId>("folder");
    const [isIconPickerOpen, setIsIconPickerOpen] = useState(true);

    const [searchQuery, setSearchQuery] = useState('');

    const [sortBy, setSortBy] = useState<SortOption>('newest');

    const navigate = useNavigate();

    useEffect(() => {
        const dialog = createWorkspaceRef.current;
        if (!dialog) return;

        if (isCreatedOpen && !dialog.open) {
            dialog.showModal();
        }else if (!isCreatedOpen && dialog.open) {
            dialog.close();
        }
    }, [isCreatedOpen]);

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

        if (!selectedIcon){
            setCreateError('Please select an icon for the workspace');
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
                    name,
                    icon: selectedIcon,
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
            setSelectedIcon("folder");
            setIsIconPickerOpen(true);
            setCreateError('');
            setIsCreatedOpen(false);
       }catch(error){
        setCreateError(error instanceof Error ? error.message : 'Something went wrong');
       }finally{
        setIsCreating(false);
       }
    }


    const  totalWorkspaces = workspaces.length;

    const adminWorkspaces = workspaces.filter((workspace)=> workspace.role === 'ADMIN').length;

    const editorWorkspaces = workspaces.filter((workspace)=> workspace.role === 'EDITOR').length;

    const filteredWorkspaces = workspaces.filter((workspace)=> workspace.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const sortedWorkspaces = [...filteredWorkspaces].sort((a, b)=> {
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
            {/* PAGE HEADER */}
            <div className="df-workspaces-heading">
                <div>
                    <h1>My Workspaces</h1>
                    <p>Organize your documents and collaborate with your team.</p>
                </div>

                <button 
                    type="button"
                    className="df-primary-button"
                    onClick={()=> {
                        setWorkspaceName('');
                        setSelectedIcon("folder");
                        setIsIconPickerOpen(true);
                        setCreateError('');
                        setIsCreatedOpen(true);
                    }}
                    >
                        <Plus size={17}/>
                    Create Workspace
                </button>
            </div>

            {/* SEARCH + SORT */}
            <div className="df-workspaces-toolbar">
                    <label className="df-workspaces-search">
                        <Search size={18} aria-hidden="true"/>
                        <span className="df-sr-only">
                            Search workspaces
                        </span>

                        <input 
                            type="search"
                            placeholder="Search workspaces..."
                            value={searchQuery}
                            onChange={(event)=> setSearchQuery(event.target.value)}
                        />
                    </label>
                    <label className="df-workspaces-sort">
                        Sort by
                        <select
                            value={sortBy}
                            onChange={(event)=> setSortBy(event.target.value as SortOption)}
                            >
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="name">Name</option>
                        </select>
                    </label>
            </div>

            {/* WORKSPACES CARDS */}
            {isLoading ? (
                <p className="df-workspaces-message">Loading workspaces...</p>
            ) : loadError ? (
                <p className="workspace-error" alert="alert">{loadError}</p>
            ): workspaces.length === 0 ? (
                <div className="df-workspaces-empty">
                    <h2>Your next project starts here</h2>
                    <p>Create your first workspace to get started.</p>
                    <button
                        className="df-primary-button"
                        onClick={()=> setIsCreatedOpen(true)} 
                        >
                            <Plus size={17}/>
                            Create Workspace
                    </button>
                </div>
            ): filteredWorkspaces.length === 0 ? (
                <div className="df-workspaces-empty">
                    <h2>No matching workspaces</h2>
                    <p>Try another name or clear your search</p>
                    <button
                        className="df-secondary-button"
                        onClick={()=> setSearchQuery('')}
                    >
                        Clear Search
                    </button>
                </div>
            ) : (
                <div className="workspace-grid">
                    {sortedWorkspaces.map((workspace)=> (
                        <WorkspaceCard 
                            key={workspace.id}
                            workspace={workspace}
                        />
                    ) )}
                </div>
            )}

        {/* SUMMARY */}

        {!isLoading && !loadError && (
            <p className="df-workspaces-summary">
                {totalWorkspaces} workspaces
                <span> . </span>
                {adminWorkspaces} admin
                <span> . </span>
                {editorWorkspaces} editor
            </p>
        )}

        {/* CREATE WORKSPACE MODAL */}
        <dialog
            ref={createWorkspaceRef}
            className="df-create-dialog"
            onClose={()=> setIsCreatedOpen(false)}
            aria-labelledby="df-create-title"
        >
            <div className="df-dialog-heading">
                <h2 id="df-create-title">Create Workspace</h2>
                <button
                    type="button"
                    className="df-dialog-close"
                    aria-label="Close dialog"
                    disabled={isCreating}
                    onClick={()=> setIsCreatedOpen(false)}
                >
                    <X size={18}/>
                </button>
            </div>

        <p className="df-dialog-description">
           A shared home for your documents and your team.
        </p>

        <form
            noValidate
            onSubmit={(event)=> {
                event.preventDefault();
                void handleCreateWorkspace();
            }}
        >
           {/* WORKSPACE ICON */}
           <div className="df-dialog-icon-header">
                <span>Workspace icon</span>
                <small>Required</small>
           </div>

           {/* ICON PREVIEW */}
           <div className="df-dialog-icon-preview">
                <div className="df-dialog-selected-icon">
                    <WorkspaceIconGraphic icon={selectedIcon} size={25}/>
                </div>
                <div className="df-dialog-icon-description">
                    <strong>
                        {selectedIcon 
                            ? WORKSPACE_ICONS.find((item) => item.id === selectedIcon)?.label
                            : 'No icon selected'
                        }
                    </strong>  

                    <button
                        type="button"
                        className="df-dialog-icon-toggle"
                        aria-expanded={isIconPickerOpen}
                        aria-controls="df-icon-options"
                        disabled={isCreating}
                        onClick={()=> setIsIconPickerOpen((current)=> !current)}
                    >
                        {isIconPickerOpen ? 'Hide icons' : 'Choose icon'}
                    </button>                    
                </div>
           </div>

           {/* ICON PICKER */}
              {isIconPickerOpen && (
                <div
                    id="df-icon-options"
                    className="df-dialog-icon-grid"
                    role="group"
                    aria-label="Choose workspace icon"
                >
                    {WORKSPACE_ICONS.map((option) => (
                        <button
                            type="button"
                            key={option.id}
                            className={`df-dialog-icon-option ${
                                    selectedIcon === option.id ? "selected" : ""
                                }`}
                            aria-label={option.label}
                            aria-pressed={selectedIcon === option.id}
                            disabled={isCreating}
                            title={option.label}
                            onClick={()=> {
                                setSelectedIcon(option.id);
                                setCreateError('');
                            }}
                        >
                            <WorkspaceIconGraphic icon={option.id} size={25}/>
                        </button>
                    ))}
                </div>
              )}

            <p className="df-dialog-icon-hint">
                Choose an icon that represent your workspace
            </p>

            <label htmlFor="df-workspace-name">Workspace Name</label>

        <input
            id="df-workspace-name"
            className="df-create-input"
            type="text"
            placeholder="Workspace Name"
            value={workspacename}
            autoFocus
            maxLength={100}
            disabled={isCreating}
            onChange={(event)=> {
                setWorkspaceName(event.target.value);
                setCreateError('');
            }}
        />

        {createError && (
            <p className="df-dialog-error" role="alert"> {createError}</p>
        )}

        <div className="df-dialog-actions">
            <button
                type="button"
                className="df-secondary-button"
                disabled={isCreating}
                onClick={()=> setIsCreatedOpen(false)}
            >Cancel</button>
            <button
                type="submit"
                className="df-primary-button"
                disabled={isCreating}
            >
                {isCreating ? 'Creating...' : 'Create Workspace'}

            </button>

        </div>
        </form>
        </dialog>
        </DashboardLayout>
    );
}

  // return (
    //     <DashboardLayout>
    //         <DashboardHeader title="My Workspaces"
    //             subtitle='Manage your workspaces and collaborate with your team'>
    //         </DashboardHeader>
    //        <div style={{padding: '24px', width: '100%', boxSizing: 'border-box',}}>
    //             <div style={{maxWidth: '1200px', margin: '0 auto'}}>
    //                 {!isLoading && !loadError && (
    //                     <section className="dashboard-stats">
    //                         <StatsCard title="Total Workspaces" value={totalWorkspaces}  description="All your workspaces"/>
    //                         <StatsCard title="Admin Workspaces" value={adminWorkspaces}  description="Workspaces you manage"/>
    //                         <StatsCard title="Editor Workspaces" value={editorWorkspaces} description="Workspaces you can edit" />
    //                     </section>
    //                 )}

    //                {/* Create Workspace Form */}
    //                <section className="create-workspace">
    //                     <div className="create-workspace-header">
    //                         <h2>Create Workspace</h2>
    //                         <p>Give your team a place to collaborate and organize documents.</p>
    //                     </div>
    //                     <form 
    //                      className="create-workspace-field"
    //                         onSubmit={(event)=> {
    //                             event.preventDefault();
    //                             handleCreateWorkspace();
    //                         }}>
    //                             <input
    //                                 className="create-workspace-input"
    //                                 type="text"
    //                                 placeholder="Workspace Name"
    //                                 value={workspacename}
    //                                 maxLength={100}
    //                                 disabled={isCreating}
    //                                 onChange={(event)=> {
    //                                     setWorkspaceName(event.target.value);
    //                                     setCreateError('');
    //                                 }}
    //                             />

    //                             <button 
    //                                 className="create-workspace-button"
    //                                 type="submit"
    //                                 disabled={isCreating}
    //                                 >
    //                                    {isCreating ? 'Creating...' : 'Create Workspace'}
    //                             </button>
    //                     </form>

    //                     {createError && (<p className="create-workspace-error" role="alert" style={{color: '#e03131'}}>{createError}</p>)}
    //                </section>
    //                  {/* Workspace List */}

    //                  <section>
    //                         <h2>My Workspaces</h2>

    //                         <div className="workspace-search">
    //                             <input
    //                             type="text"
    //                             placeholder="Search workspaces..."
    //                             value={searchQuery}
    //                             onChange={(event)=> setSearchQuery(event.target.value)}
    //                         />
    //                         </div>

    //                         <div className="workspace-sort">
    //                             <label htmlFor="workspace-sort">Sort by:</label>
    //                             <select id="workspace-sort" value={sortBy} onChange={(event)=> setSortBy(event.target.value)}>
    //                                 <option value="name">Name</option>
    //                                 <option value="oldest">Oldest</option>
    //                                 <option value="newest">Newest</option>
    //                             </select>

    //                         </div>

    //                         {isLoading ? (
    //                             <p>Loading workspaces...</p>
                                
    //                         ) : loadError ? (
    //                             <p className="workspace-error">{loadError}</p>
    //                         ): filteredWrokspace.length === 0 ? (
    //                             <div className="workspace-empty">
    //                                 <h3>No workspaces yet</h3>
    //                                  <p>Create your first workspace to get started.</p>
    //                             </div>
    //                         ): (
    //                            <div className="workspace-grid">
    //                             {sortedWorkspaces.map((workspace)=>(
    //                                 <WorkspaceCard key={workspace.id} workspace={workspace} />
    //                             ))}
    //                            </div> 
    //                         )
    //                     }
    //                  </section>
    //             </div>
    //        </div>
    //     </DashboardLayout>
    // );
