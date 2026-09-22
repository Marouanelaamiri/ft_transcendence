/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */

import React, { useState } from 'react';

// Local JSX fallback to avoid missing global JSX typing in this environment.
declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}

interface AiAssistantProps {
  aiResponse: string;
  isAiStreaming: boolean;
  onSendPrompt: (prompt: string) => void;
  isConnected: boolean;
}

export const AiAssistant: React.FC<AiAssistantProps> = ({
  aiResponse,
  isAiStreaming,
  onSendPrompt,
  isConnected,
}) => {
  const [aiPrompt, setAiPrompt] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || !isConnected || isAiStreaming) return;

    onSendPrompt(aiPrompt);
    setAiPrompt('');
  };

  const styles = {
    aiSidebar: {
      width: '320px',
      borderLeft: '1px solid #2c2c2c',
      backgroundColor: '#1e1e1e', // Slightly darker for a cleaner side-panel look
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden',
      flexShrink: 0,
    },
    sidebarHeader: {
      padding: '16px',
      borderBottom: '1px solid #2c2c2c',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerTitle: {
      fontSize: '13px',
      fontWeight: 600,
      color: '#eaeaea',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    streamingBadge: {
      fontSize: '10px',
      color: '#5645d4',
      fontWeight: 'bold',
      textTransform: 'uppercase' as const,
      letterSpacing: '0.5px',
    },
    sidebarContent: {
      flex: 1,
      overflowY: 'auto' as const,
      padding: '16px',
      display: 'flex',
      flexDirection: 'column' as const,
    },
    aiCard: {
      padding: '16px',
      backgroundColor: '#252525',
      border: '1px solid #333',
      borderRadius: '8px',
      fontSize: '13px',
      lineHeight: '1.6',
      color: '#d4d4d4',
    },
    emptyState: {
      marginTop: '40px',
      textAlign: 'center' as const,
      padding: '0 16px',
    },
    emptyTitle: {
      fontSize: '14px',
      fontWeight: 600,
      color: '#eaeaea',
      marginBottom: '8px',
    },
    emptySubtitle: {
      fontSize: '12px',
      color: '#858585',
      lineHeight: '1.5',
    },
    footerWrapper: {
      padding: '16px',
      borderTop: '1px solid #2c2c2c',
      backgroundColor: '#1e1e1e',
    },
    inputContainer: {
      display: 'flex',
      alignItems: 'center',
      backgroundColor: '#252525',
      border: '1px solid #333',
      borderRadius: '8px',
      padding: '4px 6px',
      transition: 'border-color 0.2s',
    },
    promptInput: {
      flex: 1,
      padding: '8px 10px',
      backgroundColor: 'transparent',
      border: 'none',
      color: '#ffffff',
      fontSize: '13px',
      outline: 'none',
    },
    submitBtn: {
      width: '28px',
      height: '28px',
      backgroundColor: '#5645d4',
      border: 'none',
      borderRadius: '6px',
      color: '#ffffff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      transition: 'opacity 0.2s',
    },
    disclaimer: {
      textAlign: 'center' as const,
      fontSize: '10px',
      color: '#666666',
      marginTop: '12px',
      lineHeight: '1.4',
    }
  };

  const isSubmitDisabled = isAiStreaming || !aiPrompt.trim() || !isConnected;

  return (
    <aside style={styles.aiSidebar}>
      <div style={styles.sidebarHeader}>
        <div style={styles.headerTitle}>
          <span>✨</span> Gemini Copilot
        </div>
        {isAiStreaming && <span style={styles.streamingBadge}>Streaming...</span>}
      </div>

      <div style={styles.sidebarContent}>
        {aiResponse ? (
          <div style={styles.aiCard}>
            <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'Inter, sans-serif' }}>
              {aiResponse}
            </div>
          </div>
        ) : (
          <div style={styles.emptyState}>
            <div style={styles.emptyTitle}>How can I help you today?</div>
            <div style={styles.emptySubtitle}>
              Ask me to draft content, brainstorm ideas, or highlight text in your document to rewrite and translate it instantly.
            </div>
          </div>
        )}
      </div>

      <div style={styles.footerWrapper}>
        <form onSubmit={handleSubmit}>
          <div style={{ ...styles.inputContainer, borderColor: isAiStreaming ? '#333' : '#444' }}>
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Message Gemini..."
              style={styles.promptInput}
              disabled={isAiStreaming || !isConnected}
            />
            <button
              type="submit"
              disabled={isSubmitDisabled}
              style={{
                ...styles.submitBtn,
                opacity: isSubmitDisabled ? 0.4 : 1,
                cursor: isSubmitDisabled ? 'default' : 'pointer'
              }}
            >
              {/* Simple up arrow SVG for the submit button */}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="19" x2="12" y2="5"></line>
                <polyline points="5 12 12 5 19 12"></polyline>
              </svg>
            </button>
          </div>
        </form>
        
        <div style={styles.disclaimer}>
          AI can make mistakes. Please verify important information.
        </div>
      </div>
    </aside>
  );
};