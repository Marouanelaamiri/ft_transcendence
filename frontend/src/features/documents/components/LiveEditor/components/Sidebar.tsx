
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    FileText,
    Plus,
    Pencil,
    Trash2,
    Search,
    Check,
    X,
} from 'lucide-react';

import {
    getDocument,
    listDocuments,
    createDocument,
    renameDocument,
    deleteDocument,
    getWorkspaceRole,
    type DocumentSummary,
    type WorkspaceRole,
} from '../../api/documents.api';

type SidebarProps = {
    documentId: string;
    title: string;
    username: string;
    isConnected: boolean;
    onCurrentDocumentRenamed?: (title: string) => void;
};

// Reusable styles matching the existing dark editor.
const styles: Record<string, CSSProperties> = {
    sidebar: {
        width: 240,
        height: '100vh',
        boxSizing: 'border-box',
        flexShrink: 0,
        minWidth: 0,
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        background: '#202020',
        borderRight: '1px solid #2c2c2c',
        color: '#eaeaea',
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: 16,
        borderBottom: '1px solid #2c2c2c',
        fontWeight: 600,
    },
    badge: {
        padding: 7,
        background: '#5645d4',
        borderRadius: 6,
        fontSize: 11,
        color: '#fff',
    },
    content: {
        flex: 1,
        minHeight: 0,
        minWidth: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        boxSizing: 'border-box',
        padding: 12,
    },
    section: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        margin: '18px 0 8px',
        color: '#999',
        fontSize: 11,
        fontWeight: 700,
        textTransform: 'uppercase',
    },
    row: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        width: '100%',
        boxSizing: 'border-box',
        padding: '9px 8px',
        background: 'transparent',
        border: 'none',
        borderRadius: 6,
        color: '#aaa',
        cursor: 'pointer',
        textAlign: 'left',
        fontSize: 13,
        minWidth: 0,
    },
    active: {
        background: '#302c40',
        color: '#fff',
    },
    iconButton: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 5,
        background: 'transparent',
        border: 'none',
        color: '#aaa',
        cursor: 'pointer',
        flexShrink: 0,
    },
    input: {
        width: '100%',
        minWidth: 0,
        padding: 8,
        background: '#191919',
        border: '1px solid #45405e',
        borderRadius: 6,
        color: '#fff',
        fontSize: 12,
        boxSizing: 'border-box',
    },
    footer: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        minWidth: 0,
        gap: 8,
        padding: 14,
        borderTop: '1px solid #2c2c2c',
        fontSize: 12,
    },
};

export function Sidebar({
    documentId,
    title,
    username,
    isConnected,
    onCurrentDocumentRenamed,
}: SidebarProps) {
    const navigate = useNavigate();
    const location = useLocation();

    const [workspaceId, setWorkspaceId] = useState<string | null>(null);
    const [role, setRole] = useState<WorkspaceRole | null>(null);
    const [documents, setDocuments] = useState<DocumentSummary[]>([]);

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [creating, setCreating] = useState(false);
    const [newTitle, setNewTitle] = useState('');

    const [renamingId, setRenamingId] = useState<string | null>(null);
    const [renameTitle, setRenameTitle] = useState('');

    const canEdit = role === 'ADMIN' || role === 'EDITOR';
    const canDelete = role === 'ADMIN';

    // Load documents from the current document's workspace.
    useEffect(() => {
        let active = true;

        setLoading(true);
        setDocuments([]);
        setWorkspaceId(null);
        setRole(null);
        setError('');

        async function load() {
            try {
                const current = await getDocument(documentId);

                const [docs, userRole] = await Promise.all([
                    listDocuments(current.orgId),
                    getWorkspaceRole(current.orgId),
                ]);

                if (!active) return;

                setWorkspaceId(current.orgId);
                setDocuments(docs);
                setRole(userRole);
            } catch (err) {
                if (active) {
                    setError(
                        err instanceof Error ? err.message : 'Loading failed'
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        void load();

        return () => {
            active = false;
        };
    }, [documentId]);

    function openDocument(id: string) {
        if (id === documentId) return;

        navigate({
            pathname: `/document/${id}`,
            search: location.search,
        });
    }

    async function handleCreate(event: FormEvent) {
        event.preventDefault();

        const name = newTitle.trim();
        if (!workspaceId || !canEdit || !name || busy) return;

        setBusy(true);
        setError('');

        try {
            const created = await createDocument(workspaceId, name);
            setCreating(false);
            setNewTitle('');
            openDocument(created.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Creation failed');
        } finally {
            setBusy(false);
        }
    }

    async function handleRename(document: DocumentSummary) {
        const name = renameTitle.trim();
        if (!canEdit || !name || busy) return;

        if (name === document.title) {
            setRenamingId(null);
            return;
        }

        setBusy(true);
        setError('');

        try {
            const updated = await renameDocument(document.id, name);

            setDocuments((previous) =>
                previous.map((item) =>
                    item.id === document.id ? updated : item
                )
            );

            if (document.id === documentId) {
                onCurrentDocumentRenamed?.(updated.title);
            }

            setRenamingId(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Rename failed');
        } finally {
            setBusy(false);
        }
    }

    async function handleDelete(document: DocumentSummary) {
        if (!canDelete || busy) return;

        if (!window.confirm(`Delete "${document.title}" permanently?`)) {
            return;
        }

        setBusy(true);
        setError('');

        try {
            await deleteDocument(document.id);

            const remaining = documents.filter(
                (item) => item.id !== document.id
            );

            setDocuments(remaining);

            if (document.id === documentId) {
                if (remaining.length > 0) {
                    openDocument(remaining[0].id);
                } else if (workspaceId) {
                    navigate(`/workspace/${workspaceId}`);
                }
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Deletion failed');
        } finally {
            setBusy(false);
        }
    }

    const visibleDocuments = documents.filter((document) =>
        document.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <aside style={styles.sidebar}>
            {/* Header */}
            <div style={styles.header}>
                <span style={styles.badge}>DF</span>
                <span>DocFlow</span>
            </div>

            <div style={styles.content}>
                {/* Back to Workspace */}
                <button
                    type="button"
                    style={styles.row}
                    onClick={() =>
                        navigate(
                            workspaceId ? `/workspace/${workspaceId}` : '/workspace'
                        )
                    }
                >
                    <ArrowLeft size={16} />
                    Back to Workspace
                </button>

                {/* Search */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginTop: 14,
                    padding: '0 8px',
                    border: '1px solid #333',
                    borderRadius: 6,
                    background: '#191919',
                }}>
                    <Search size={15} color="#999" />
                    <input
                        type="search"
                        placeholder="Quick Find"
                        aria-label="Search documents"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        style={{
                            ...styles.input,
                            border: 'none',
                            background: 'transparent',
                        }}
                    />
                </div>

                {/* Workspace Documents */}
                <div style={styles.section}>
                    <span>Workspace Pages</span>

                    {canEdit && (
                        <button
                            type="button"
                            style={styles.iconButton}
                            aria-label="New document"
                            title="New document"
                            onClick={() => setCreating(true)}
                        >
                            <Plus size={17} />
                        </button>
                    )}
                </div>

                {/* Create Form */}
                {creating && canEdit && (
                    <form onSubmit={handleCreate} style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        marginBottom: 12,
                    }}>
                        <input
                            style={styles.input}
                            placeholder="Document title"
                            aria-label="Document title"
                            value={newTitle}
                            maxLength={120}
                            autoFocus
                            disabled={busy}
                            onChange={(event) => setNewTitle(event.target.value)}
                        />

                        <div style={{ display: 'flex', gap: 8 }}>
                            <button
                                type="submit"
                                disabled={busy || !newTitle.trim()}
                                style={styles.iconButton}
                            >
                                <Check size={15} />
                                Create
                            </button>

                            <button
                                type="button"
                                disabled={busy}
                                style={styles.iconButton}
                                onClick={() => {
                                    setCreating(false);
                                    setNewTitle('');
                                }}
                            >
                                <X size={15} />
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {loading && <p style={{ fontSize: 12 }}>Loading documents...</p>}

                {error && (
                    <p role="alert" style={{ fontSize: 12, color: '#ff777c' }}>
                        {error}
                    </p>
                )}

                {!loading && visibleDocuments.length === 0 && !error && (
                    <p style={{ fontSize: 12, color: '#999' }}>
                        No documents found.
                    </p>
                )}

                {/* Document List */}
                {visibleDocuments.map((document) => {
                    const isActive = document.id === documentId;
                    const isRenaming = renamingId === document.id;

                    return (
                        <div
                            key={document.id}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                width: '100%',
                                minWidth: 0,
                                gap: 2,
                                marginBottom: 2,
                            }}
                        >
                            {isRenaming ? (
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        void handleRename(document);
                                    }}
                                    style={{ display: 'flex', flex: 1, minWidth: 0 }}
                                >
                                    <input
                                        style={styles.input}
                                        value={renameTitle}
                                        aria-label="Rename document"
                                        maxLength={120}
                                        autoFocus
                                        disabled={busy}
                                        onChange={(event) =>
                                            setRenameTitle(event.target.value)
                                        }
                                    />

                                    <button
                                        type="submit"
                                        style={styles.iconButton}
                                        disabled={busy || !renameTitle.trim()}
                                        aria-label="Save name"
                                    >
                                        <Check size={15} />
                                    </button>

                                    <button
                                        type="button"
                                        style={styles.iconButton}
                                        disabled={busy}
                                        onClick={() => setRenamingId(null)}
                                        aria-label="Cancel rename"
                                    >
                                        <X size={15} />
                                    </button>
                                </form>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        style={{
                                            ...styles.row,
                                            ...(isActive ? styles.active : {}),
                                            flex: '1 1 0%',
                                            width: 'auto',
                                            minWidth: 0,
                                        }}
                                        onClick={() => openDocument(document.id)}
                                    >
                                        <FileText size={15} />
                                        <span style={{
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}>
                                            {isActive ? title : document.title}
                                        </span>
                                    </button>

                                    {canEdit && (
                                        <button
                                            type="button"
                                            style={styles.iconButton}
                                            disabled={busy}
                                            title="Rename"
                                            aria-label={`Rename ${document.title}`}
                                            onClick={() => {
                                                setRenamingId(document.id);
                                                setRenameTitle(document.title);
                                            }}
                                        >
                                            <Pencil size={14} />
                                        </button>
                                    )}

                                    {canDelete && (
                                        <button
                                            type="button"
                                            style={styles.iconButton}
                                            disabled={busy}
                                            title="Delete"
                                            aria-label={`Delete ${document.title}`}
                                            onClick={() => void handleDelete(document)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* User and Connection Status */}
            <div style={styles.footer}>
                <div style={{ minWidth: 0, overflow: 'hidden' }}>
                    <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{username}</strong>
                    <div style={{ color: '#999', fontSize: 11 }}>
                        {role ?? 'Workspace member'}
                    </div>
                </div>

                <span style={{
                    fontSize: 11,
                    flexShrink: 0,
                    color: isConnected ? '#8cddb5' : '#ff777c',
                }}>
                    {isConnected ? 'Online' : 'Offline'}
                </span>
            </div>
        </aside>
    );
}
