import React, { useState } from 'react';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';

interface PromptBoxProps {
  onSendPrompt: (prompt: string) => void;
  isAiStreaming: boolean;
  isConnected: boolean;
}

export default function PromptBox({
  onSendPrompt,
  isAiStreaming,
  isConnected,
}: PromptBoxProps) {
  const [aiPrompt, setAiPrompt] = useState<string>('');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!aiPrompt.trim() || !isConnected || isAiStreaming) {
      return;
    }

    onSendPrompt(aiPrompt);
    setAiPrompt('');
  };

  const isSubmitDisabled =
    isAiStreaming ||
    !aiPrompt.trim() ||
    !isConnected;

  const styles = {
    footerWrapper: {
      padding: '16px',
      borderTop: '1px solid #242D39',
      backgroundColor: '#111820',
    },

    inputContainer: {
      display: 'flex',
      alignItems: 'center',
      backgroundColor: '#192029',
      border: '1px solid #2B3543',
      borderRadius: '10px',
      padding: '4px 6px',
    },

    promptInput: {
      flex: 1,
      minWidth: 0,
      fontFamily: 'inherit',
      padding: '8px 10px',
      backgroundColor: 'transparent',
      border: 'none',
      color: '#F2F3F7',
      fontSize: '13px',
      outline: 'none',
    },

    submitBtn: {
      width: '32px',
      height: '32px',
      backgroundColor: '#8050FF',
      border: 'none',
      borderRadius: '6px',
      color: '#F2F3F7',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      transition: 'opacity 0.2s',
    },

    disclaimer: {
      textAlign: 'center' as const,
      fontSize: '10px',
      color: '#8B98AA',
      marginTop: '12px',
      lineHeight: '1.4',
    },
  };

  return (
    <div style={styles.footerWrapper}>
      <form onSubmit={handleSubmit}>
        <div
          style={{
            ...styles.inputContainer,
            borderColor: isAiStreaming ? '#2B3543' : '#3B4758',
          }}
        >
          <Input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Message Gemini..."
            style={styles.promptInput}
            disabled={isAiStreaming || !isConnected}
          />

          <Button
            type="submit"
            disabled={isSubmitDisabled}
            style={{
              ...styles.submitBtn,
              opacity: isSubmitDisabled ? 0.4 : 1,
              cursor: isSubmitDisabled ? 'default' : 'pointer',
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="19" x2="12" y2="5" />
              <polyline points="5 12 12 5 19 12" />
            </svg>
          </Button>
        </div>
      </form>

      <div style={styles.disclaimer}>
        AI can make mistakes. Please verify important information.
      </div>
    </div>
  );
}
