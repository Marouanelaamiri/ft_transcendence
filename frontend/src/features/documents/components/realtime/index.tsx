import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useLiveEditorSocket } from '../hooks/useLiveEditorSocket';
import { Sidebar } from '../LiveEditor/components/Sidebar';
import { EditorCanvas } from '../LiveEditor/components/EditorCanvas';
import { AiAssistant } from '../LiveEditor/components/AiAssistant';

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
const urlUser = params ? params.get('user') : '';
const urlUsername = params ? params.get('username') : '';

const TEST_DOCUMENT_ID = 'doc-test-123';
const TEST_USER_ID = urlUser ? `user-${urlUser.toLowerCase()}` : `user-p1`;
const TEST_USERNAME = urlUsername || (urlUser ? `Person ${urlUser.toUpperCase()}` : `Person 1 Dev`);

export default function LiveEditor() {
  const { socket, isConnected } = useSocket();

  const {
    documentText,
    activeUsers,
    aiResponse,
    isAiStreaming,
    systemAlert,
    textareaRef,
    handleEditorChange,
    sendAiPrompt,
    sendContextAction,
  } = useLiveEditorSocket({
    socket,
    isConnected,
    documentId: TEST_DOCUMENT_ID,
    userId: TEST_USER_ID,
    username: TEST_USERNAME,
  });

  const [title, setTitle] = useState<string>('System Design & Monolith Blueprint');
  const [showCover, setShowCover] = useState<boolean>(true);
  const [pageIcon, setPageIcon] = useState<string>('🚀');

  const containerStyle: React.CSSProperties = {
    display: 'flex',
    height: '100vh',
    width: '100vw',
    backgroundColor: '#191919',
    color: '#eaeaea',
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    overflow: 'hidden',
  };

  const globalResetCss = `
    html, body, #root {
      margin: 0 !important;
      padding: 0 !important;
      background-color: #191919 !important;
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
            color: '#ffffff',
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
        title={title}
        username={TEST_USERNAME}
        isConnected={isConnected}
        showCover={showCover}
        setShowCover={setShowCover}
        pageIcon={pageIcon}
        setPageIcon={setPageIcon}
      />

      <EditorCanvas
        title={title}
        setTitle={setTitle}
        content={documentText}
        onChange={handleEditorChange}
        activeUsers={activeUsers}
        isConnected={isConnected}
        showCover={showCover}
        pageIcon={pageIcon}
        textareaRef={textareaRef}
        onContextAction={sendContextAction}
      />

      <AiAssistant
        aiResponse={aiResponse}
        isAiStreaming={isAiStreaming}
        onSendPrompt={sendAiPrompt}
        isConnected={isConnected}
      />
    </div>
  );
}