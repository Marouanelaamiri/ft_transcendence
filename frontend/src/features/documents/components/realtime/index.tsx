import React, { useEffect, useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useLiveEditorSocket } from '../hooks/useLiveEditorSocket';
import { Sidebar } from '../LiveEditor/components/Sidebar';
import { EditorCanvas } from '../LiveEditor/components/EditorCanvas';
import { AiAssistant } from '../LiveEditor/components/AiAssistant';
import { useAuth } from '../../../../context/AuthContext';
import { useNavigate, useParams, useOutletContext } from 'react-router-dom';
const NARROW_EDITOR = '(max-width: 1100px)';

export default function LiveEditor() {

	const { setPageName, setSectionName } = useOutletContext<{
		setPageName: (name: string) => void;
		setSectionName: (name: string) => void;
	}>();
	const {
		socket,
		isConnected,
		connectionError,
		authRequired,
	} = useSocket();

	const { user, logout } = useAuth();
	const navigate = useNavigate();
	const { documentId } = useParams<{ documentId: string }>();


	const activeDocumentId = documentId ?? '';
	const activeUserId = user?.id ?? '';
	const activeUsername = user?.name ?? '';

	// title defined 
	const [title, setTitle] = useState<string>('Untitled');
	// custom hook to manage live editor socket interactions
	const {
		isDocumentReady,
		canEdit,
		documentText,
		saveStatus,
		activeUsers,
		aiResponse,
		isAiStreaming,
		isInlineAiStreaming,
		systemAlert,
		textareaRef,
		handleEditorChange,
		sendAiPrompt,
		sendContextAction,
		lockedBy,
		remoteCursors,
		sendCursorPosition,
		failedDraft,
		dismissFailedDraft,
		updateDocumentTitle,
	} = useLiveEditorSocket({

		socket,
		isConnected,
		documentId: activeDocumentId,
		userId: activeUserId,
		username: activeUsername,
		onTitleChange: setTitle,

	});

	// Combine UI state update with network broadcast
	const handleTitleChange = (newTitle: string) => {
		if (!canEdit || !isConnected) return;

		setTitle(newTitle);
		updateDocumentTitle(newTitle);
	};

	// visibility preferences is separate from the actual sidebar visibility state, which is controlled by the media query and user toggles
	const [isNarrow, setIsNarrow] = useState(() => window.matchMedia(NARROW_EDITOR).matches);
	const [showDesktopAi, setShowDesktopAi] = useState(true);
	const [showDesktopDocuments, setShowDesktopDocuments] = useState(true);
	const [narrowPanel, setNarrowPanel] = useState<'documents' | 'ai' | null>(null);
	const [workspaceName, setWorkspaceName] = useState<string | null>(null);
	useEffect(() => {
		setPageName(workspaceName ?? 'Workspace');
		setSectionName(title || 'Untitled');
	}, [workspaceName, title, setPageName, setSectionName]);

	useEffect(() => {
		return () => {
			setPageName('');
			setSectionName('');
		};
	}, [setPageName, setSectionName]);
	
	useEffect(() => {
		const mediaQuery = window.matchMedia(NARROW_EDITOR);
		const update = () => {
			setIsNarrow(mediaQuery.matches);
			setNarrowPanel(null);
		};
		mediaQuery.addEventListener('change', update);
		return () => mediaQuery.removeEventListener('change', update);
	}, []);

	useEffect(() => setNarrowPanel(null), [activeDocumentId]);

	const isAiSidebarVisible = isNarrow ? narrowPanel === 'ai' : showDesktopAi;
	const isDocumentSidebarVisible = isNarrow ? narrowPanel === 'documents' : showDesktopDocuments;
	const toggleAiSidebar = () => {
		if (isNarrow) setNarrowPanel(current => current === 'ai' ? null : 'ai');
		else setShowDesktopAi(visible => !visible);
	};
	const toggleDocumentSidebar = () => {
		if (isNarrow) setNarrowPanel(current => current === 'documents' ? null : 'documents');
		else setShowDesktopDocuments(visible => !visible);
	};

	const editorContainerClass = [
		'relative flex h-full w-full flex-1 min-h-0 min-w-0 overflow-hidden',
		'bg-[#0D1117] text-[#F2F3F7] [color-scheme:dark]',
		'font-[Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe_UI",Roboto,sans-serif]',
		'[&_*]:[scrollbar-color:#465169_transparent] [&_*]:[scrollbar-width:thin]',
		'[&_button:focus-visible]:[outline:2px_solid_#8b5cf6]',
		'[&_button:focus-visible]:[outline-offset:3px]',
		'[&_.docflow-panel-toggle:hover]:!bg-[#1c222a] [&_.docflow-panel-toggle:hover]:!text-[#eef1f6]',
		'[@media(max-width:1100px)]:[&>aside]:!absolute',
		'[@media(max-width:1100px)]:[&>aside]:[inset-block:0]',
		'[@media(max-width:1100px)]:[&>aside]:z-[105]',
		'[@media(max-width:1100px)]:[&>aside]:max-w-[calc(100%_-_24px)]',
		'[@media(max-width:1100px)]:[&>#docflow-document-sidebar]:left-0',
		'[@media(max-width:1100px)]:[&>#docflow-ai-sidebar]:right-0',
	].join(' ');
	const connectionAlertClass = [
		'fixed left-1/2 top-4 z-[2000] -translate-x-1/2',
		'rounded-lg border border-[#9c3a64] bg-[#2a1a1a] px-4 py-3 text-[#F2F3F7]',
	].join(' ');
	const signInButtonClass = 'ml-3';
	const systemAlertBaseClass = [
		'fixed right-4 top-4 z-[1000] rounded-lg border px-4 py-3',
		'text-[12px] text-[#eef1f6] shadow-[0_8px_24px_rgba(0,0,0,0.5)]',
	].join(' ');
	const systemAlertClass = [
		systemAlertBaseClass,
		systemAlert?.type === 'error'
			? 'border-[#9c3a64] bg-[#2a1a1a]'
			: 'border-[#2a6d41] bg-[#1a2a1a]',
	].join(' ');
	const systemAlertLabelClass = 'font-bold';

	return (
		<div className={editorContainerClass}>
			{
				connectionError && (
					<div role="alert" className={connectionAlertClass}>
						<span>{connectionError}</span>

						{authRequired && (
							<button
								type="button"
								className={signInButtonClass}
								onClick={() => {
									logout();
									navigate('/login', { replace: true });
								}}
							>
								Sign in
							</button>
						)}
					</div>
				)
			}
			{systemAlert && (
				<div className={systemAlertClass}>
					<span className={systemAlertLabelClass}>
						{systemAlert.type === 'error' ? '🛑 Error: ' : '✅ Success: '}
					</span>
					{systemAlert.message}
				</div>
			)}
			{isDocumentReady ? (
				<>
					<Sidebar
						isVisible={isDocumentSidebarVisible}
						onToggle={toggleDocumentSidebar}
						documentId={activeDocumentId}
						title={title}
						onCurrentDocumentRenamed={setTitle}
						onWorkspaceNameChange={setWorkspaceName}
					/>
					<EditorCanvas
						isDocumentSidebarVisible={isDocumentSidebarVisible}
						isAiSidebarVisible={isAiSidebarVisible}
						onToggleDocumentSidebar={toggleDocumentSidebar}
						onToggleAiSidebar={toggleAiSidebar}
						canEdit={canEdit}
						lockedBy={lockedBy}
						remoteCursors={remoteCursors}
						sendCursorPosition={sendCursorPosition}
						title={title}
						setTitle={handleTitleChange}
						saveStatus={saveStatus}
						content={documentText}
						onChange={handleEditorChange}
						activeUsers={activeUsers}
						isConnected={isConnected}
						textareaRef={textareaRef}
						onContextAction={sendContextAction}
						workspaceName={workspaceName}
						isInlineAiStreaming={isInlineAiStreaming}
						failedDraft={failedDraft}
						onDismissFailedDraft={dismissFailedDraft}
					/>
					<AiAssistant
						isVisible={isAiSidebarVisible}
						onToggle={toggleAiSidebar}
						aiResponse={aiResponse}
						isAiStreaming={isAiStreaming}
						onSendPrompt={sendAiPrompt}
						isConnected={isConnected}
					/>
				</>
			) : (
				<div role="status" className="p-6">Opening document…</div>
			)}
		</div>
	);
}