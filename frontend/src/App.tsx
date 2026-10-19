import React from "react";
// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
// import LiveEditor from "./features/documents/components/realtime";

// [START]  iaskour imports
// import WorkspaceDashboard from "./features/workspace/pages/WorkspaceDashboard";
// import WorkspaceDetails from "./features/workspace/pages/WorkspaceDetails";
// import AcceptInvitation from "./features/workspace/pages/AcceptInvitation";
// [END]
// LOGIN
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";

const routes = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  
]);

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={routes} />
    </AuthProvider>
    // <BrowserRouter>
    //   <div
    //     style={{
    //       margin: 0,
    //       padding: 0,
    //       overflow: 'hidden',
    //       height: '100vh',
    //       width: '100vw',
    //       backgroundColor: '#191919',
    //     }}
    //   >
    //     <Routes>
    //       {/* Redirect root visitors to a default test document */}
    //       <Route path="/" element={<Navigate to="/document/document-1?user=1" replace />} />
    //       {/* Dynamic route captures whatever ID is in the URL */}
    //       <Route path="/document/:documentId" element={<LiveEditor />} />

    //       {/* [START] idriss askour route (work spaces) */}
    //       <Route path="/workspace" element={<WorkspaceDashboard />} />

    //       <Route path="/workspace/:id" element={<WorkspaceDetails />} />

    //       <Route path="/workspace/invitations/:token/accept" element={<AcceptInvitation />} />
    //       {/* [END] idriss askour route (work spaces) */}
    //     </Routes>
    //   </div>
    // </BrowserRouter>
  );
}
