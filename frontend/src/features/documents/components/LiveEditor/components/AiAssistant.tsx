import React from 'react';
import PromptBox from '../../ai/PromptBox';
import StreamView from '../../ai/StreamView';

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
  return (
    <aside
      style={{
        width: '320px',
        borderLeft: '1px solid #242D39',
        backgroundColor: '#111820',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          height: '60px',
          boxSizing: 'border-box',
          flexShrink: 0,
          padding: '0 18px',
          borderBottom: '1px solid #242D39',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#F2F3F7',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>✨</span>
          Gemini Copilot
        </div>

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
