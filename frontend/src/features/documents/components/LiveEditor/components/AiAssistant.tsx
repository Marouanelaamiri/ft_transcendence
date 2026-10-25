import React from 'react';
import { PanelRightClose } from 'lucide-react';
import { editorTheme, panelToggleStyle } from '../../utils/editorTheme';
import PromptBox from '../../ai/PromptBox';
import StreamView from '../../ai/StreamView';

interface AiAssistantProps {
  aiResponse: string;
  isAiStreaming: boolean;
  onSendPrompt: (prompt: string) => void;
  isConnected: boolean;
  isVisible?: boolean;
  onToggle?: () => void;
}

export const AiAssistant: React.FC<AiAssistantProps> = ({
  aiResponse,
  isAiStreaming,
  onSendPrompt,
  isConnected,
  isVisible = true,
  onToggle,
}) => {
  return (
    <aside
      id="docflow-ai-sidebar"
      aria-label="Gemini assistant"
      style={{
        width: '320px',
        height: '100%',
        minHeight: 0,
        borderLeft: `1px solid ${editorTheme.border}`,
        backgroundColor: editorTheme.background,
        display: isVisible ? 'flex' : 'none',
        flexDirection: 'column',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          height: editorTheme.headerHeight,
          boxSizing: 'border-box',
          flexShrink: 0,
          padding: '0 14px',
          borderBottom: `1px solid ${editorTheme.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: editorTheme.text,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>✨</span>
          Gemini Copilot
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {isAiStreaming && (
          <span
            style={{
              fontSize: '10px',
              color: '#B59AFF',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            Streaming...
          </span>
        )}
        {onToggle && (
          <button type="button" className="docflow-panel-toggle" style={panelToggleStyle}
            onClick={onToggle} aria-label="Hide AI sidebar" title="Hide AI sidebar"
            aria-expanded={isVisible} aria-controls="docflow-ai-sidebar">
            <PanelRightClose size={18} />
          </button>
        )}
        </div>
      </div>

      <StreamView aiResponse={aiResponse} />

      <PromptBox
        onSendPrompt={onSendPrompt}
        isAiStreaming={isAiStreaming}
        isConnected={isConnected}
      />
    </aside>
  );
};
