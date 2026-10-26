import { editorTheme } from '../utils/editorTheme';
import React from 'react';

interface StreamViewProps {
  aiResponse: string;
}

export default function StreamView({
  aiResponse,
}: StreamViewProps) {
  const styles = {
    sidebarContent: {
      flex: 1,
      minHeight: 0,
      overflowWrap: 'anywhere' as const,
      overflowY: 'auto' as const,
      padding: '16px',
      display: 'flex',
      flexDirection: 'column' as const,
    },

    aiCard: {
      padding: '16px',
      backgroundColor: editorTheme.surface,
      border: `1px solid ${editorTheme.border}`,
      borderRadius: '12px',
      fontSize: '13px',
      lineHeight: '1.75',
      color: '#D5DCE6',
    },

    emptyState: {
      marginTop: '64px',
      textAlign: 'center' as const,
      padding: '0 16px',
    },

    emptyTitle: {
      fontSize: '14px',
      fontWeight: 600,
      color: editorTheme.text,
      marginBottom: '8px',
    },

    emptySubtitle: {
      fontSize: '12px',
      color: editorTheme.muted,
      lineHeight: '1.5',
    },
  };

  return (
    <div style={styles.sidebarContent}>
      {aiResponse ? (
        <div style={styles.aiCard}>
          <div
            style={{
              whiteSpace: 'pre-wrap',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {aiResponse}
          </div>
        </div>
      ) : (
        <div style={styles.emptyState}>
          <div style={styles.emptyTitle}>
            How can I help you today?
          </div>

          <div style={styles.emptySubtitle}>
            Ask me something and wait ...
          </div>
        </div>
      )}
    </div>
  );
}
