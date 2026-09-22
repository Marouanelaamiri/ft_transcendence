/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */

import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useLiveEditorSocket } from '../hooks/useLiveEditorSocket';
import { Sidebar } from '../LiveEditor/components/Sidebar';
import { EditorCanvas } from '../LiveEditor/components/EditorCanvas';
import { AiAssistant } from '../LiveEditor/components/AiAssistant';

// Local JSX fallback
declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
const urlUser = params ? params.get('user') : '';
const urlUsername = params ? params.get('username') : '';

const TEST_DOCUMENT_ID = 'doc-test-123';
const TEST_USER_ID = urlUser ? `user-${urlUser.toLowerCase()}` : `user-p1`;
const TEST_USERNAME = urlUsername || (urlUser ? `${urlUser.toUpperCase()}` : `Person 1 Dev`);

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
  
  // Sidebar visibility and hover states
  const [isAiSidebarVisible, setIsAiSidebarVisible] = useState<boolean>(true);
  const [isHoveringEdge, setIsHoveringEdge] = useState<boolean>(false);

  const containerStyle: React.CSSProperties = {
    display: 'flex',
    height: '100vh',
    width: '100vw',
    backgroundColor: '#191919',
    color: '#eaeaea',
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    overflow: 'hidden',
    position: 'relative',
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
            backgroundColor: '#202020',
            border: '1px solid #2c2c2c',
            borderRight: 'none',
            borderRadius: '4px 0 0 4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#eaeaea',
            fontSize: '9px',
            opacity: isHoveringEdge ? 1 : 0, // <-- CHANGED: Now completely invisible until hovered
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