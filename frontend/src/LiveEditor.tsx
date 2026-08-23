import { useState, useEffect } from 'react';
import { useSocket } from './features/documents/components/hooks/useSocket';

export default function LiveEditor() {
  const { socket, isConnected } = useSocket();
  const [documentText, setDocumentText] = useState('');

  const handleTyping = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDocumentText(event.target.value);
  };
  useEffect(() => {
    if (!isConnected) return;

    const debounceTimer = setTimeout(() => {
      socket.emit('textEdit', { payload: documentText });
      console.log('📡 Payload broadcasted after 500ms delay.');
    }, 500);

    return () => clearTimeout(debounceTimer);
    
  }, [documentText, isConnected, socket]);

  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '2rem auto' }}>
      <h3 style={{ textAlign: 'left', color: '#4CAF50' }}>Live Document Room</h3>
      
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