/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useLiveEditorSocket } from '../hooks/useLiveEditorSocket';
import { Sidebar } from '../LiveEditor/components/Sidebar';
import { EditorCanvas } from '../LiveEditor/components/EditorCanvas';
import { AiAssistant } from '../LiveEditor/components/AiAssistant';
import { editorTheme } from '../utils/editorTheme';
import { useAuth } from '../../../../context/AuthContext';

const NARROW_EDITOR = '(max-width: 1100px)';

export default function LiveEditor() {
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

	// Define the title state BEFORE passing it to the hook
	const [title, setTitle] = useState<string>('Untitled');

	const {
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

	// Keep desktop visibility preferences separate from temporary narrow-window panels.
	const [isNarrow, setIsNarrow] = useState(() => window.matchMedia(NARROW_EDITOR).matches);
	const [showDesktopAi, setShowDesktopAi] = useState(true);
	const [showDesktopDocuments, setShowDesktopDocuments] = useState(true);
	const [narrowPanel, setNarrowPanel] = useState<'documents' | 'ai' | null>(null);
	const [workspaceName, setWorkspaceName] = useState<string | null>(null);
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

	const containerStyle: React.CSSProperties = {
		display: 'flex',
		flex: 1,
		height: '100%',
		width: '100%',
		minHeight: 0,
		minWidth: 0,
		backgroundColor: editorTheme.background,
		color: editorTheme.text,
		colorScheme: 'dark',
		fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
		overflow: 'hidden',
		position: 'relative',
	};
	const editorCss = `
    .docflow-editor * {
      scrollbar-color: #465169 transparent;
      scrollbar-width: thin;
    }
    .docflow-editor button:focus-visible {
      outline: 2px solid ${editorTheme.accent};
      outline-offset: 3px;
    }
    .docflow-editor .docflow-panel-toggle:hover {
      background: ${editorTheme.surface} !important;
      color: ${editorTheme.text} !important;
    }
    @media ${NARROW_EDITOR} {
      .docflow-editor > aside {
        position: absolute !important;
        inset-block: 0;
        z-index: 105;
        max-width: calc(100% - 24px);
      }
      .docflow-editor > #docflow-document-sidebar { left: 0; }
      .docflow-editor > #docflow-ai-sidebar { right: 0; }
    }
  `;

	return (
		<div className="docflow-editor" style={containerStyle}>
			<style>{editorCss}</style>
			{connectionError && (
				<div
					role="alert"
					style={{
						position: 'fixed',
						top: 16,
						left: '50%',
						transform: 'translateX(-50%)',
						zIndex: 2000,
						padding: '12px 16px',
						background: '#2a1a1a',
						border: '1px solid #9c3a64',
						borderRadius: 8,
						color: '#F2F3F7',
					}}
				>
					<span>{connectionError}</span>

					{authRequired && (
						<button
							type="button"
							style={{ marginLeft: 12 }}
							onClick={() => {
								logout();
								navigate('/login', { replace: true });
							}}
						>
							Sign in
						</button>
					)}
				</div>
			)}
			{systemAlert && (
				<div
					style={{
						position: 'fixed',
						top: '16px',
						right: '16px',
						zIndex: 1000,
						padding: '12px 16px',
						borderRadius: '8px',
						backgroundColor: systemAlert.type === 'error' ? '#2a1a1a' : '#1a2a1a',
						border: `1px solid ${systemAlert.type === 'error' ? '#9c3a64' : '#2a6d41'}`,
						color: editorTheme.text,
						fontSize: '12px',
						boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
					}}
				>
					<span style={{ fontWeight: 'bold' }}>
						{systemAlert.type === 'error' ? '🛑 Error: ' : '✅ Success: '}
					</span>
					{systemAlert.message}
				</div>
			)}
			{/* <AppSidebar title="DocFlow" /> */}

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
			/>

			{/* Edge Hover Zone & Toggle Button */}
			{/* Replaced by accessible controls in the panel headers. */}

			<AiAssistant
				isVisible={isAiSidebarVisible}
				onToggle={toggleAiSidebar}
				aiResponse={aiResponse}
				isAiStreaming={isAiStreaming}
				onSendPrompt={sendAiPrompt}
				isConnected={isConnected}
			/>
		</div>
	);
}
