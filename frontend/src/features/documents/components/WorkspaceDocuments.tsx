
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus } from 'lucide-react';

import {
    listDocuments,
    createDocument,
    type DocumentSummary,
} from './api/documents.api';

import '../../workspace/components/WorkspaceMembers.css';
import '../../workspace/pages/WorkspaceDashboard.css';

type Props = {
    workspaceId: string;
    role?: 'ADMIN' | 'EDITOR' | 'VIEWER';
};

export default function WorkspaceDocuments({
    workspaceId,
    role,
}: Props) {
    const navigate = useNavigate();

    const [documents, setDocuments] = useState<DocumentSummary[]>([]);
    const [title, setTitle] = useState('');
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState('');

    const canCreate = role === 'ADMIN' || role === 'EDITOR';

    // Load documents for the selected workspace.
    useEffect(() => {
        let active = true;

        setLoading(true);
        setDocuments([]);
        setError('');

        listDocuments(workspaceId)
            .then((result) => {
                if (active) setDocuments(result);
            })
            .catch((err: unknown) => {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Failed to load documents'
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [workspaceId]);

    function openDocument(documentId: string) {
        // Temporary development user until JWT is ready.
        navigate(`/document/${documentId}?user=1`);
    }

    async function handleCreate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const name = title.trim();
        if (!canCreate || !name || creating) return;

        setCreating(true);
        setError('');

        try {
            const document = await createDocument(workspaceId, name);

            // Open the new document directly in LiveEditor.
            openDocument(document.id);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to create document'
            );
        } finally {
            setCreating(false);
        }
    }

    return (
        <section className="df-members">
            <div className="df-members-heading">
                <div>
                    <h2>Documents <span>{documents.length}</span></h2>
                    <p>Open or create a workspace document.</p>
                </div>
            </div>

            {canCreate && (
                <form
                    onSubmit={handleCreate}
                    style={{
                        display: 'flex',
                        gap: 12,
                        marginBottom: 24,
                    }}
                >
                    <input
                        className="df-create-input"
                        type="text"
                        placeholder="New document title"
                        aria-label="New document title"
                        maxLength={120}
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        disabled={creating}
                        required
                    />

                    <button
                        className="df-primary-button"
                        type="submit"
                        disabled={creating || !title.trim()}
                        style={{ whiteSpace: 'nowrap' }}
                    >
                        <Plus size={16} />
                        {creating ? 'Creating...' : 'New Document'}
                    </button>
                </form>
            )}

            {error && (
                <p className="df-dialog-error" role="alert">
                    {error}
                </p>
            )}

            {loading ? (
                <p>Loading documents...</p>
            ) : documents.length === 0 ? (
                <p className="df-members-empty">
                    No documents in this workspace yet.
                </p>
            ) : (
                <div className="df-members-table-container">
                    <table className="df-members-table">
                        <thead>
                            <tr>
                                <th>Document</th>
                                <th>Updated</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {documents.map((document) => (
                                <tr key={document.id}>
                                    <td>
                                        <div className="df-member-info">
                                            <FileText size={20} />
                                            <strong>{document.title}</strong>
                                        </div>
                                    </td>

                                    <td>
                                        {new Date(
                                            document.updatedAt
                                        ).toLocaleDateString()}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="df-secondary-button"
                                            onClick={() =>
                                                openDocument(document.id)
                                            }
                                        >
                                            Open
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
