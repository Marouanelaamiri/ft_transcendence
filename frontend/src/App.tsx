import React from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";

import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import ProtectedRoute from "./pages/ProtectedRoute";

// [START]  iaskour imports
import WorkspaceDashboard from "./features/workspace/pages/WorkspaceDashboard";
import WorkspaceDetails from "./features/workspace/pages/WorkspaceDetails";
import AcceptInvitation from "./features/workspace/pages/AcceptInvitation";
// [END]
import LiveEditor from "./features/documents/components/realtime";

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
  {
    path: "/workspace/invitations/:token/accept",
    element: <AcceptInvitation />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/workspace",
        element: <WorkspaceDashboard />,
      },
      {
        path: "/workspace/:id",
        element: <WorkspaceDetails />,
      },
      // [START] added by malaamir for live editor
      {
        path: "/document/:documentId",
        element: <LiveEditor />,
      },
      // [END] end of my changes
    ],
  },
]);

export default function App() {
  return <RouterProvider router={routes} />;
}
