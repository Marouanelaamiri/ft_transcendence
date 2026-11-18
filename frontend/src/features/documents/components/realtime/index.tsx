/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */

//need some changes after person4 finish authentication and authorization

import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useLiveEditorSocket } from '../hooks/useLiveEditorSocket';
import { Sidebar } from '../LiveEditor/components/Sidebar';
import { EditorCanvas } from '../LiveEditor/components/EditorCanvas';
import { AiAssistant } from '../LiveEditor/components/AiAssistant';
import { editorTheme } from '../utils/editorTheme';
import { useAuth } from '../../../../context/AuthContext';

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

	// Sidebar visibility and hover states
	const [isAiSidebarVisible, setIsAiSidebarVisible] = useState<boolean>(true);
	const [isDocumentSidebarVisible, setIsDocumentSidebarVisible] = useState<boolean>(true);

	const containerStyle: React.CSSProperties = {
		display: 'flex',
		flex: 1,
		height: '100%',
		width: '100%',
		minHeight: 0,
		minWidth: 0,
		backgroundColor: editorTheme.background,
		color: editorTheme.text,
		fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
		overflow: 'hidden',
		position: 'relative',
	};
	const globalResetCss = `
    html, body, #root {
      margin: 0 !important;
      padding: 0 !important;
      background-color: ${editorTheme.background} !important;
      overflow: hidden !important;
      height: 100% !important;
      width: 100% !important;
    }
    .docflow-editor button:focus-visible {
      outline: 2px solid ${editorTheme.accent}; outline-offset: 3px;
    }
    .docflow-editor .docflow-panel-toggle:hover {
      background: ${editorTheme.surface} !important;
      color: ${editorTheme.text} !important;
    }
	  .docflow-editor > .dashboard-sidebar {
  flex: 0 0 200px;
  width: 200px;
  height: 100%;
  min-height: 0;
  border-right: 1px solid #2a323d;
}

.docflow-editor > .dashboard-sidebar .df-sidebar-close {
  display: none;
}
  .docflow-editor > .dashboard-sidebar {
  background: ${editorTheme.background};
  padding: 0 12px 0;
  gap: 20px;
  border-right: 1px solid ${editorTheme.border};
}

.docflow-editor > .dashboard-sidebar > .df-brand {
  height: ${editorTheme.headerHeight}px;
  min-height: ${editorTheme.headerHeight}px;
  box-sizing: border-box;
  flex-shrink: 0;
  margin: 0 -12px;
  padding: 0 16px;
  border-bottom: 1px solid ${editorTheme.border};
}
.dashboard-content:has(> .docflow-editor) {
  display: flex;
  padding: 0;
  overflow: hidden;
}
  `;

	return (
		<div className="docflow-editor" style={containerStyle}>
			<style dangerouslySetInnerHTML={{ __html: globalResetCss }} />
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
				onToggle={() => setIsDocumentSidebarVisible(visible => !visible)}
				documentId={activeDocumentId}
				title={title}
				username={activeUsername}
				isConnected={isConnected}
				onCurrentDocumentRenamed={setTitle}
			/>

			<EditorCanvas
				isDocumentSidebarVisible={isDocumentSidebarVisible}
				isAiSidebarVisible={isAiSidebarVisible}
				onToggleDocumentSidebar={() => setIsDocumentSidebarVisible(visible => !visible)}
				onToggleAiSidebar={() => setIsAiSidebarVisible(visible => !visible)}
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
				isAiStreaming={isAiStreaming}
			/>

			{/* Edge Hover Zone & Toggle Button */}
			{/* Replaced by accessible controls in the panel headers. */}

			<AiAssistant
				isVisible={isAiSidebarVisible}
				onToggle={() => setIsAiSidebarVisible(visible => !visible)}
				aiResponse={aiResponse}
				isAiStreaming={isAiStreaming}
				onSendPrompt={sendAiPrompt}
				isConnected={isConnected}
			/>
		</div>
	);
}
