import React from 'react';
import LiveEditor from './LiveEditor';

export default function App() {
  return (
    <div style={{ margin: 0, padding: 0, overflow: 'hidden', height: '100vh', width: '100vw', backgroundColor: '#191919' }}>
      <LiveEditor />
    </div>
  );
}