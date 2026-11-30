import { useAuth } from '../../../../../context/AuthContext';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
	ArrowLeft,
	FileText,
	Plus,
	Pencil,
	Trash2,
	Search,
	Check,
	X,
	PanelLeftClose,
} from 'lucide-react';
import { editorTheme, panelToggleStyle } from '../../utils/editorTheme';
import { forgetRecentDocument, rememberOpenedDocument, renameRecentDocument } from '../../utils/recentDocuments';
import {
	getDocument,
	listDocuments,
	createDocument,
	renameDocument,
	deleteDocument,
	getWorkspaceRole,
	type DocumentSummary,
	type WorkspaceRole,
	getWorkspaceSummary,
} from '../../api/documents.api';

type SidebarProps = {
	documentId: string;
	title: string;
	isVisible?: boolean;
	onToggle?: () => void;
	onCurrentDocumentRenamed?: (title: string) => void;
	onWorkspaceNameChange?: (name: string | null) => void;
};

// Document sidebar styles using the workspace palette.
const styles: Record<string, CSSProperties> = {
	sidebar: {
		position: 'relative',
		zIndex: 100,

		width: 240,
		height: '100%',
		minHeight: 0,
		boxSizing: 'border-box',
		flexShrink: 0,
		minWidth: 0,
		overflowX: 'hidden',
		display: 'flex',
		flexDirection: 'column',
		background: editorTheme.background,
		borderRight: `1px solid ${editorTheme.border}`,
		color: editorTheme.text,
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		padding: '0 14px',
		height: editorTheme.headerHeight,
		boxSizing: 'border-box',
		flexShrink: 0,
		justifyContent: 'space-between',
		borderBottom: `1px solid ${editorTheme.border}`,
		fontWeight: 600,
		fontSize: 14,
	},
	badge: {
		padding: 7,
		background: editorTheme.accent,
		borderRadius: 6,
		fontSize: 11,
		color: editorTheme.text,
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
		margin: '24px 4px 10px',
		letterSpacing: '0.06em',
		color: editorTheme.muted,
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
		padding: '10px 8px',
		background: 'transparent',
		border: 'none',
		borderRadius: 8,
		color: '#B5C0CF',
		cursor: 'pointer',
		textAlign: 'left',
		fontSize: 13,
		minWidth: 0,
	},
	active: {
		background: editorTheme.active,
		color: editorTheme.text,
	},
	iconButton: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		padding: 6,
		gap: 4,
		borderRadius: 6,
		background: 'transparent',
		border: 'none',
		color: '#B5C0CF',
		cursor: 'pointer',
		flexShrink: 0,
	},
	input: {
		width: '100%',
		minWidth: 0,
		padding: '9px 10px',
		background: editorTheme.surface,
		border: '1px solid #3B4758',
		borderRadius: 6,
		color: editorTheme.text,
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
		borderTop: `1px solid ${editorTheme.border}`,
		fontSize: 12,
	},
};

export function Sidebar({
	documentId,
	title,
	isVisible = true,
	onToggle,
	onCurrentDocumentRenamed,
	onWorkspaceNameChange,
}: SidebarProps) {
	const { user } = useAuth();
	const userId = user?.id;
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
	const [documentToDelete, setDocumentToDelete] = useState<DocumentSummary | null>(null);
	const [deleteError, setDeleteError] = useState('');
	const deleteDialogRef = useRef<HTMLDialogElement>(null);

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
				if (!active) return;
				if (userId) rememberOpenedDocument(userId, current);
				const [docs, workspace] = await Promise.all([
					listDocuments(current.workspaceId),
					getWorkspaceSummary(current.workspaceId),
				]);

				if (!active) return;

				setWorkspaceId(current.workspaceId);
				setDocuments(docs);
				setRole(workspace?.role ?? null);
				onWorkspaceNameChange?.(workspace?.name ?? null);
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
	}, [documentId, userId, onWorkspaceNameChange]);

	  // Listen for workspace renames from another tab.
  useEffect(() => {
    if (!workspaceId || !onWorkspaceNameChange) return;

    let active = true;
    const channel = new BroadcastChannel('docflow:workspace-renamed');

    channel.onmessage = ({ data }) => {
      if (data?.workspaceId !== workspaceId) return;

      void getWorkspaceSummary(workspaceId)
        .then((workspace) => {
          if (active) onWorkspaceNameChange(workspace?.name ?? null);
        })
        .catch(() => {
          // Keep the current name if the refresh fails.
        });
    };

    return () => {
      active = false;
      channel.close();
    };
  }, [workspaceId, onWorkspaceNameChange]);

	function openDocument(id: string) {
		if (id === documentId) return;

		navigate({
			pathname: `/workspace/document/${id}`,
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
			if (userId) renameRecentDocument(userId, updated);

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

	function requestDelete(document: DocumentSummary) {
		if (!canDelete || busy) return;
		setDeleteError('');
		setDocumentToDelete(document);
		deleteDialogRef.current?.showModal();
	}

	async function handleDelete() {
		const document = documentToDelete;
		if (!document || !canDelete || busy) return;

		setBusy(true);
		setError('');
		setDeleteError('');

		try {
			await deleteDocument(document.id);
			if (userId) forgetRecentDocument(userId, document.id);
			const remaining = documents.filter(
				(item) => item.id !== document.id
			);

			setDocuments(remaining);
			deleteDialogRef.current?.close();

			if (document.id === documentId) {
				if (remaining.length > 0) {
					openDocument(remaining[0].id);
				} else if (workspaceId) {
					navigate(`/workspace/${workspaceId}`);
				}
			}
		} catch (err) {
			setDeleteError(err instanceof Error ? err.message : 'Deletion failed');
		} finally {
			setBusy(false);
		}
	}

	const visibleDocuments = documents.filter((document) =>
		document.title.toLowerCase().includes(search.toLowerCase())
	);

	return (
		<aside id="docflow-document-sidebar" aria-label="Document navigation"
			style={{ ...styles.sidebar, display: isVisible ? 'flex' : 'none' }}>
			{/* Header */}
			<div style={styles.header}>
				<span>Documents</span>
				{onToggle && (
					<button type="button" className="docflow-panel-toggle" style={panelToggleStyle}
						onClick={onToggle} aria-label="Hide document sidebar" title="Hide document sidebar"
						aria-expanded={isVisible} aria-controls="docflow-document-sidebar">
						<PanelLeftClose size={18} />
					</button>
				)}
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
					border: `1px solid ${editorTheme.border}`,
					borderRadius: 6,
					background: editorTheme.surface,
				}}>
					<Search size={15} color={editorTheme.muted} />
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
							onClick={() => {
								setCreating(true);
							}}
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
					<p style={{ fontSize: 12, color: editorTheme.muted }}>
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
										<FileText size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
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
											onClick={() => requestDelete(document)}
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
			<dialog
				ref={deleteDialogRef}
				aria-labelledby="docflow-delete-title"
				aria-describedby="docflow-delete-description"
				onCancel={(event) => { if (busy) event.preventDefault(); }}
				onClose={() => { setDocumentToDelete(null); setDeleteError(''); }}
				className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-[#354151] bg-[#192029] p-5 text-[#F2F3F7] shadow-xl backdrop:bg-black/65"
			>
				<h2 id="docflow-delete-title" className="text-lg font-semibold">Delete document?</h2>
				<p id="docflow-delete-description" className="mt-2 text-sm text-[#ABB7C9] [overflow-wrap:anywhere]">
					<strong className="text-[#F2F3F7]">{documentToDelete?.title}</strong> will be permanently deleted.
				</p>
				{deleteError && <p role="alert" className="mt-3 text-sm text-[#FFB0BC]">{deleteError}</p>}
				<div className="mt-5 flex justify-end gap-2">
					<button type="button" autoFocus disabled={busy}
						className="rounded-md border border-[#354151] px-3 py-2 text-sm disabled:opacity-50"
						onClick={() => deleteDialogRef.current?.close()}>
						Cancel
					</button>
					<button type="button" disabled={busy || !canDelete || !documentToDelete}
						className="rounded-md bg-[#A72D43] px-3 py-2 text-sm font-semibold text-white hover:enabled:bg-[#BA3850] disabled:opacity-50"
						onClick={() => void handleDelete()}>
						{busy ? 'Deleting…' : 'Delete document'}
					</button>
				</div>
			</dialog>
		</aside>
	);
}
