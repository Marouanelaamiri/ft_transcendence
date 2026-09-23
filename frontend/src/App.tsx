import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LiveEditor from './features/documents/components/realtime';

export default function App() {
  return (
    <BrowserRouter>
      <div
        style={{
          margin: 0,
          padding: 0,
          overflow: 'hidden',
          height: '100vh',
          width: '100vw',
          backgroundColor: '#191919',
        }}
      >
        <Routes>
          {/* Redirect root visitors to a default test document */}
          <Route path="/" element={<Navigate to="/document/doc-test-123" replace />} />
          
          {/* Dynamic route captures whatever ID is in the URL */}
          <Route path="/document/:documentId" element={<LiveEditor />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}