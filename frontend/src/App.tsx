import { useSocket } from './features/documents/components/hooks/useSocket';
import LiveEditor from './LiveEditor';
export default function App() {
  const { isConnected } = useSocket();

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif', textAlign: 'center', backgroundColor: '#1e1e2f', minHeight: '100vh', color: '#fff' }}>
      
      <img 
        src="https://media.giphy.com/media/Jk4ZT6R0OEUoM/giphy.gif" 
        alt="Workspace GIF" 
        style={{ borderRadius: '12px', maxWidth: '150px', marginBottom: '1rem' }}
      />

      <h2>ft_transcendence Live Workspace</h2>
      
      <div style={{ margin: '1rem 0' }}>
        <strong>Gateway Status: </strong> 
        {isConnected ? '🟢 Online' : '🔴 Offline'}
      </div>

      {/* 2. Display the editor block on the screen */}
      <LiveEditor />

    </div>
  );
}