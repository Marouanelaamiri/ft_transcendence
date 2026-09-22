import React, { useState } from 'react';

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

  const promptSuggestions = [
    { label: '✨ Summarize Document', text: 'Provide a highly concise summary of this entire document.' },
    { label: '✍️ Refine Prose Style', text: 'Polish the writing quality and readability of this workspace document.' },
    { label: '🌐 Translate into Arabic', text: 'Translate the active text document content into classical Arabic.' },
  ];

  const handleSuggestionClick = (text: string) => {
    if (isAiStreaming) return;
    setAiPrompt(text);
  };

  const styles = {
    aiSidebar: {
      width: '320px',
      borderLeft: '1px solid #2c2c2c',
      backgroundColor: '#202020',
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden',
      flexShrink: 0,
    },
    sidebarHeader: {
      padding: '14px 16px',
      borderBottom: '1px solid #2c2c2c',
      backgroundColor: '#202020',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sidebarContent: {
      flex: 1,
      overflowY: 'auto' as const,
      padding: '16px',
    },
    aiCard: {
      padding: '14px',
      backgroundColor: '#191919',
      border: '1px solid #2c2c2c',
      borderRadius: '8px',
      fontSize: '13px',
      lineHeight: '1.5',
      color: '#eaeaea',
    },
    aiInputForm: {
      padding: '14px',
      borderTop: '1px solid #2c2c2c',
      backgroundColor: '#202020',
    },
    promptInput: {
      width: '100%',
      padding: '10px 12px',
      backgroundColor: '#191919',
      border: '1px solid #2c2c2c',
      borderRadius: '6px',
      color: '#ffffff',
      fontSize: '13px',
      outline: 'none',
      boxSizing: 'border-box' as const,
      marginBottom: '8px',
    },
    purpleBtn: {
      width: '100%',
      padding: '10px',
      backgroundColor: '#5645d4',
      border: 'none',
      borderRadius: '8px',
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: '13px',
      cursor: 'pointer',
      textAlign: 'center' as const,
      boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
    },
    quickBtn: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '8px 10px',
      color: '#eaeaea',
      borderRadius: '6px',
      fontSize: '11px',
      fontWeight: 500,
      cursor: 'pointer',
      width: '100%',
      backgroundColor: '#1c1c1c',
      border: '1px solid #2c2c2c',
      textAlign: 'left' as const,
      marginBottom: '2px',
    },
  };

  return (
    <aside style={styles.aiSidebar}>
      <div style={styles.sidebarHeader}>
        <span style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>🤖 Gemini Copilot</span>
        {isAiStreaming && (
          <span style={{ fontSize: '10px', color: '#5645d4', fontWeight: 'bold' }}>Streaming...</span>
        )}
      </div>

      <div style={styles.sidebarContent}>
        <div style={{ marginBottom: '16px' }}>
          <p
            style={{
              fontSize: '9px',
              fontWeight: 700,
              color: '#787671',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '8px',
            }}
          >
            Quick Actions
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {promptSuggestions.map((item, idx) => (
              <button
                key={idx}
                disabled={isAiStreaming || !isConnected}
                onClick={() => handleSuggestionClick(item.text)}
                style={styles.quickBtn}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #2c2c2c', margin: '16px 0' }} />

        {aiResponse ? (
          <div style={styles.aiCard}>
            <p
              style={{
                fontSize: '9px',
                fontWeight: 700,
                color: '#787671',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '8px',
                borderBottom: '1px solid #2c2c2c',
                paddingBottom: '4px',
              }}
            >
              Copilot Response
            </p>
            <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '12px' }}>
              {aiResponse}
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              border: '1px dashed #2c2c2c',
              borderRadius: '8px',
              color: '#787671',
              fontSize: '12px',
            }}
          >
            <span style={{ fontSize: '24px', display: 'block', marginBottom: '8px' }}>💡</span>
            <p style={{ fontWeight: 600, color: '#eaeaea', marginBottom: '4px' }}>AI Interactive Node</p>
            <p style={{ fontSize: '11px', lineHeight: '1.4' }}>
              Highlight text and right-click to invoke context tools, or ask questions below.
            </p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} style={styles.aiInputForm}>
        <input
          type="text"
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="Ask Copilot anything..."
          style={styles.promptInput}
        />
        <button
          type="submit"
          disabled={isAiStreaming || !aiPrompt.trim() || !isConnected}
          style={{
            ...styles.purpleBtn,
            backgroundColor: isAiStreaming || !aiPrompt.trim() || !isConnected ? '#3c3c3c' : '#5645d4',
            color: isAiStreaming || !aiPrompt.trim() || !isConnected ? '#787671' : '#ffffff',
          }}
        >
          {isAiStreaming ? 'AI is composing...' : 'Generate Text'}
        </button>
      </form>
    </aside>
  );
};