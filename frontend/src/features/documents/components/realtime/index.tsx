/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */

//need some changes after person4 finish authentication and authorization

import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useLiveEditorSocket } from '../hooks/useLiveEditorSocket';
import { Sidebar } from '../LiveEditor/components/Sidebar';
import { EditorCanvas } from '../LiveEditor/components/EditorCanvas';
import { AiAssistant } from '../LiveEditor/components/AiAssistant';
import { useAuth } from '../../../../context/AuthContext';

export default function LiveEditor() {

	const { socket, isConnected } = useSocket();
	const { user } = useAuth();
	const { documentId } = useParams<{ documentId: string }>();

	
	const activeDocumentId = documentId ?? '';
	const activeUserId = user?.id ?? '';
	const activeUsername = user?.name ?? '';

	// Define the title state BEFORE passing it to the hook
	const [title, setTitle] = useState<string>('Untitled');

	const {
		canEdit,
		documentText,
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
	const [isHoveringEdge, setIsHoveringEdge] = useState<boolean>(false);

	const containerStyle: React.CSSProperties = {
		display: 'flex',
		height: '100vh',
		width: '100vw',
		backgroundColor: '#0D1117',
		color: '#F2F3F7',
		fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
		overflow: 'hidden',
		position: 'relative',
	};

	const globalResetCss = `
    html, body, #root {
      margin: 0 !important;
      padding: 0 !important;
      background-color: #0D1117 !important;
      overflow: hidden !important;
      height: 100% !important;
      width: 100% !important;
    }
  `;

	return (
		<div style={containerStyle}>
			<style dangerouslySetInnerHTML={{ __html: globalResetCss }} />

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
						color: '#F2F3F7',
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

			<Sidebar
				documentId={activeDocumentId}
				title={title}
				username={activeUsername}
				isConnected={isConnected}
				onCurrentDocumentRenamed={setTitle}
			/>

			<EditorCanvas
				canEdit={canEdit}
				lockedBy={lockedBy}
				remoteCursors={remoteCursors}
				sendCursorPosition={sendCursorPosition}
				title={title}
				setTitle={handleTitleChange}
				content={documentText}
				onChange={handleEditorChange}
				activeUsers={activeUsers}
				isConnected={isConnected}
				textareaRef={textareaRef}
				onContextAction={sendContextAction}
				isAiStreaming={isAiStreaming}
			/>

			{/* Edge Hover Zone & Toggle Button */}
			<div
				onMouseEnter={() => setIsHoveringEdge(true)}
				onMouseLeave={() => setIsHoveringEdge(false)}
				onClick={() => setIsAiSidebarVisible(!isAiSidebarVisible)}
				style={{
					position: 'fixed',
					top: 0,
					right: isAiSidebarVisible ? '320px' : '0px',
					width: '16px',
					height: '100vh',
					zIndex: 50,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					cursor: 'pointer',
				}}
			>
				<div
					style={{
						width: '16px',
						height: '48px',
						backgroundColor: '#192029',
						border: '1px solid #242D39',
						borderRight: 'none',
						borderRadius: '4px 0 0 4px',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						color: '#F2F3F7',
						fontSize: '9px',
						opacity: isHoveringEdge ? 1 : 0,
						transition: 'opacity 0.2s',
						boxShadow: '-2px 0 5px rgba(0,0,0,0.1)',
					}}
				>
					{isAiSidebarVisible ? '▶' : '◀'}
				</div>
			</div>

			{isAiSidebarVisible && (
				<AiAssistant
					aiResponse={aiResponse}
					isAiStreaming={isAiStreaming}
					onSendPrompt={sendAiPrompt}
					isConnected={isConnected}
				/>
			)}
		</div>
	);
}
