import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LiveEditor from './features/documents/components/realtime';

// [START]  iaskour imports
import WorkspaceDashboard from './features/workspace/pages/WorkspaceDashboard';
import WorkspaceDetails from './features/workspace/pages/WorkspaceDetails'
import AcceptInvitation from './features/workspace/pages/AcceptInvitation';
// [END]

export default function App() {
  return (
    <BrowserRouter>
       <Routes>
          {/* Redirect root visitors to a default test document */}
          <Route path="/" element={<Navigate to="/document/document-1?user=1" replace />} />
          {/* Dynamic route captures whatever ID is in the URL */}
          <Route path="/document/:documentId" element={
            <div
              style={{
                width: '100%',
                height: '100vh',
                overflow: "hidden",
                backgroundColor: "#191919",
              }}
            >
              <LiveEditor />
            </div>
          } />


          {/* [START] idriss askour route (work spaces) */}
          <Route path="/workspace" element={<WorkspaceDashboard />} />

          <Route path="/workspace/:id" element={<WorkspaceDetails />} />

          <Route path="/workspace/invitations/:token/accept" element={<AcceptInvitation />} />
 
          {/* [END] idriss askour route (work spaces) */}
        </Routes>
    </BrowserRouter>
  );
}