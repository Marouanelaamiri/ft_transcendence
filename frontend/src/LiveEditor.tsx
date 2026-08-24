import { useState, useEffect, useRef } from 'react';
import { useSocket } from './features/documents/components/hooks/useSocket';
import { DocumentEditPayload } from './types/shared-websocket-types';
// Our shared type
const TEST_DOCUMENT_ID = 'doc-test-123';
const TEST_USER_ID = 'user-p1';

export default function LiveEditor() {
  const { socket, isConnected } = useSocket();
  const [documentText, setDocumentText] = useState('');
  
  // Use a Ref to store the sequence/revision counter.
  // Acts like a 'static int' in C — it persists and mutates without triggering re-renders
  const revisionRef = useRef(0);

  const handleTyping = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDocumentText(event.target.value);
  };

  useEffect(() => {
    // Avoid sending initial empty strings on mount
    if (!isConnected || !socket || !documentText) return;

    // Start the debounce timer
    const debounceTimer = setTimeout(() => {
      revisionRef.current += 1;
      
      const payload: DocumentEditPayload = {
        documentId: TEST_DOCUMENT_ID,
        userId: TEST_USER_ID,
        changes: {
          from: { line: 0, ch: 0 },
          to: { line: 0, ch: 0 },
          text: [documentText],
        },
        revision: revisionRef.current
      };

      socket.emit('doc:edit', payload);
      console.log(`📡 Payload broadcasted (Rev: ${revisionRef.current}) after 500ms delay.`);
    }, 500);

    return () => clearTimeout(debounceTimer);
    
  }, [documentText, isConnected, socket]);

  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '2rem auto' }}>
      <h3 style={{ textAlign: 'left', color: isConnected ? '#4CAF50' : '#f87171' }}>
        Live Document Room {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
      </h3>
      
      <textarea
        value={documentText}
        onChange={handleTyping}
        disabled={!isConnected}
        placeholder={isConnected ? "Start typing to broadcast..." : "Connecting to server..."}
        style={{
          width: '100%',
          height: '60vh',
          padding: '1.5rem',
          fontSize: '1.2rem',
          backgroundColor: '#2a2a35',
          color: '#ffffff',
          border: isConnected ? '2px solid #4CAF50' : '2px solid #ff4444',
          borderRadius: '8px',
          resize: 'none',
          outline: 'none'
        }}
      />
    </div>
  );
}