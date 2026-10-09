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