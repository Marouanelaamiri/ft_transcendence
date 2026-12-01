import { useAuth } from '../../../../../context/AuthContext';
import { useEffect, useRef, useState, type FormEvent } from 'react';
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
import { forgetRecentDocument, rememberOpenedDocument, renameRecentDocument } from '../../utils/recentDocuments';
import {
	getDocument,
	listDocuments,
	createDocument,
	renameDocument,
	deleteDocument,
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
	// Filter documents based on the search query.
	const visibleDocuments = documents.filter((document) =>document.title.toLowerCase().includes(search.toLowerCase()));
	// CSS classes for styling
	const sidebarClass = ['relative z-[100] box-border h-full w-60 min-h-0 min-w-0 shrink-0','flex-col overflow-x-hidden border-r border-[#2a323d] bg-[#0d1117] text-[#eef1f6]',isVisible ? 'flex' : 'hidden',].join(' ');
	const sidebarHeaderClass ='box-border flex h-14 shrink-0 items-center justify-between gap-2.5 border-b border-[#2a323d] px-3.5 text-sm font-semibold';
	const sidebarContentClass ='box-border min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3';
	const searchBoxClass ='mt-3.5 flex items-center gap-2 rounded-md border border-[#2a323d] bg-[#1c222a] px-2';
	const searchInputClass ='box-border w-full min-w-0 rounded-md border-0 bg-transparent px-2.5 py-[9px] text-[12px] text-[#eef1f6]';
	const workspacePagesHeadingClass ='mx-1 mb-2.5 mt-6 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.06em] text-[#94a0b2]';
	const sidebarIconButtonClass ='flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border-0 bg-transparent p-1.5 text-[#B5C0CF]';
	const documentInputClass ='box-border w-full min-w-0 rounded-md border border-[#3b4758] bg-[#1c222a] px-2.5 py-[9px] text-[12px] text-[#eef1f6]';
	const sidebarRowBaseClass ='box-border flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border-0 px-2 py-2.5 text-left text-[13px]';
	const sidebarRowInactiveClass = 'bg-transparent text-[#b5c0cf]';
	const sidebarRowActiveClass = 'bg-[#30274c] text-[#eef1f6]';
	const backToWorkspaceClass =`${sidebarRowBaseClass} ${sidebarRowInactiveClass} w-full`;
	const documentRowClass = 'mb-0.5 flex w-full min-w-0 items-center gap-0.5';
	const createFormClass = 'mb-3 flex flex-col gap-2';
	const createActionsClass = 'flex gap-2';
	const renameFormClass = 'flex min-w-0 flex-1';
	const documentIconClass = 'shrink-0';
	const documentNameClass = 'min-w-0 truncate';
	const sidebarMessageClass = 'text-[12px]';
	const sidebarErrorClass = `${sidebarMessageClass} text-[#ff777c]`;
	const sidebarEmptyClass = `${sidebarMessageClass} text-[#94a0b2]`;
	const sidebarCloseButtonClass = ['docflow-panel-toggle inline-flex size-[30px] shrink-0 cursor-pointer','items-center justify-center rounded-md border-0 bg-transparent p-0 text-[#94a0b2]',].join(' ');
	const searchIconClass = 'text-[#94a0b2]';

	return (
		<aside
			id="docflow-document-sidebar"
			aria-label="Document navigation"
			className={sidebarClass}
		>
			{/* Header */}
			< div className={sidebarHeaderClass} >
				<span>Documents</span>
				{
					onToggle && (
						<button type="button" className={sidebarCloseButtonClass}
							onClick={onToggle} aria-label="Hide document sidebar" title="Hide document sidebar"
							aria-expanded={isVisible} aria-controls="docflow-document-sidebar">
							<PanelLeftClose size={18} />
						</button>
					)
				}
			</div >

			<div className={sidebarContentClass}>
				{/* Back to Workspace */}
				<button
					type="button"
					className={backToWorkspaceClass}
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
				<div className={searchBoxClass}>
					<Search size={15} className={searchIconClass} />
					<input
						type="search"
						placeholder="Quick Find"
						aria-label="Search documents"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						className={searchInputClass}
					/>
				</div>

				{/* Workspace Documents */}
				<div className={workspacePagesHeadingClass}>
					<span>Workspace Pages</span>

					{canEdit && (
						<button
							type="button"
							className={sidebarIconButtonClass}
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
					<form onSubmit={handleCreate} className={createFormClass}>
						<input
							className={documentInputClass}
							placeholder="Document title"
							aria-label="Document title"
							value={newTitle}
							maxLength={120}
							autoFocus
							disabled={busy}
							onChange={(event) => setNewTitle(event.target.value)}
						/>

						<div className={createActionsClass}>
							<button
								type="submit"
								disabled={busy || !newTitle.trim()}
								className={sidebarIconButtonClass}
							>
								<Check size={15} />
								Create
							</button>

							<button
								type="button"
								disabled={busy}
								className={sidebarIconButtonClass}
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

				{loading && <p className={sidebarMessageClass}>
					Loading documents...</p>}

				{error && (
					<p role="alert" className={sidebarErrorClass}>
						{error}
					</p>
				)}

				{!loading && visibleDocuments.length === 0 && !error && (
					<p className={sidebarEmptyClass}>
						No documents found.
					</p>
				)}

				{/* Document List */}
				{visibleDocuments.map((document) => {

					const isActive = document.id === documentId;
					const isRenaming = renamingId === document.id;
					const documentRowButtonClass = [
						sidebarRowBaseClass,
						'w-auto flex-1',
						isActive ? sidebarRowActiveClass : sidebarRowInactiveClass,
					].join(' ');
					return (
						<div
							key={document.id}
							className={documentRowClass}
						>
							{isRenaming ? (
								<form
									onSubmit={(event) => {
										event.preventDefault();
										void handleRename(document);
									}}
									className={renameFormClass}								>
									<input
										className={documentInputClass}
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
										className={sidebarIconButtonClass}
										disabled={busy || !renameTitle.trim()}
										aria-label="Save name"
									>
										<Check size={15} />
									</button>

									<button
										type="button"
										className={sidebarIconButtonClass}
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
										className={documentRowButtonClass}
										onClick={() => openDocument(document.id)}
									>
										<FileText size={15} className={documentIconClass} aria-hidden="true" />
										<span className={documentNameClass}>
											{isActive ? title : document.title}
										</span>
									</button>

									{canEdit && (
										<button
											type="button"
											className={sidebarIconButtonClass}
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
											className={sidebarIconButtonClass}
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
		</aside >
	);
}
