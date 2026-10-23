import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Search, X, CircleAlert, FolderOpen} from 'lucide-react'; 
import { useNavigate } from 'react-router-dom';


import { API_BASE_URL } from '../config/api';
import DashboardLayout from '../components/DashboardLayout';
import WorkspaceCard from '../components/WorkspaceCard';
import { WORKSPACE_ICONS, WorkspaceIconGraphic, type WorkspaceIconId } from '../components/WorkspaceIcon';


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

    
    function openCreateWorkspaceDialog() {
        setWorkspaceName("");
        setSelectedIcon("folder");
        setIsIconPickerOpen(true);
        setCreateError("");
        setIsCreatedOpen(true);
    };


    useEffect(() => {
        const dialog = createWorkspaceRef.current;
        if (!dialog) return;

        if (isCreatedOpen && !dialog.open) {
            dialog.showModal();
        }else if (!isCreatedOpen && dialog.open) {
            dialog.close();
        }
    }, [isCreatedOpen]);

  
const loadWorkspaces = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
        const response = await fetch(`${API_BASE_URL}/workspace`);

        if (!response.ok) {
            throw new Error(`Failed to load workspaces: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid workspaces response");
        }

        setWorkspaces(data);
    } catch (error) {
        console.error("Failed to load workspaces:", error);

        setLoadError(
            error instanceof Error
                ? error.message
                : "Something went wrong"
        );
    } finally {
        setIsLoading(false);
    }
}, []);

useEffect(() => {
    void loadWorkspaces();
}, [loadWorkspaces]);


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
                    onClick={openCreateWorkspaceDialog}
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
            
{/* WORKSPACES STATES */}

{isLoading ? (
    <div className="df-workspaces-loading" role="status">
        <p>Loading workspaces...</p>
    </div>
) : loadError ? (
    /* 2. ERROR STATE */
    <section className="df-workspaces-empty" role="alert">
        <CircleAlert size={22} />

        <h2>Something didn't load</h2>

        <p>
            We couldn't load your workspaces.
            Your existing data is safe.
        </p>

        <button
            type="button"
            className="df-primary-button"
            onClick={() => void loadWorkspaces()}
        >
            Try again
        </button>
    </section>

    ) : workspaces.length === 0 ? (
    /* 3. EMPTY STATE */
    <section className="df-workspaces-empty">
        <FolderOpen size={23} />

        <h2>Your next project starts here</h2>

        <p>
            Create a workspace and invite your team.
        </p>

        <button
            type="button"
            className="df-primary-button"
            onClick={openCreateWorkspaceDialog}
        >
            Create Workspace
        </button>
    </section>

    ) : filteredWorkspaces.length === 0 ? (
    /* 4. NO SEARCH RESULTS */
    <section className="df-workspaces-empty">
        <Search size={23} />

        <h2>No matching workspaces</h2>

        <p>
            Try another name or clear your search.
        </p>

        <button
            type="button"
            className="df-secondary-button"
            onClick={() => setSearchQuery("")}
        >
            Clear search
        </button>
    </section>

    ) : (
    /* 5. NORMAL STATE */
    <div className="workspace-grid">
        {sortedWorkspaces.map((workspace) => (
            <WorkspaceCard
                key={workspace.id}
                workspace={workspace}
            />
        ))}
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
