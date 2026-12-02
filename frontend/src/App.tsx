import React from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";

import Register from "./features/auth/pages/Register";
import Login from "./features/auth/pages/Login";
import ProtectedRoute from "./pages/ProtectedRoute";

// [START]  iaskour imports
import WorkspaceDashboard from "./features/workspace/pages/WorkspaceDashboard";
import WorkspaceDetails from "./features/workspace/pages/WorkspaceDetails";
import AcceptInvitation from "./features/workspace/pages/AcceptInvitation";
// [END]
import LiveEditor from "./features/documents/components/realtime";
import AuthLayout from "./features/auth/layouts/AuthLayout";
import VerifyEmail from "./features/auth/pages/VerifyEmail";
import VerifyEmailPending from "./features/auth/pages/VerifyEmailPending";
import ProfileSettings from "./features/user/pages/ProfileSettings";

import ForgotPassword from "./features/auth/pages/ForgotPassword";
import ResetPassword from "./features/auth/pages/ResetPassword";
import TwoFactorLogin from "./features/auth/pages/TwoFactorLogin";
import DashboardLayout from "./features/workspace/components/DashboardLayout";
import path from "node:path";
import Administration from "./features/admin/page/Administration";

const routes = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    element: <AuthLayout />,
    children: [
      {
        path: "/login",
        element: <Login />,
      },
      {
        path: "/register",
        element: <Register />,
      },
      {
        path: "/verify-email",
        element: <VerifyEmail />,
      },
      {
        path: "/verify-email-pending",
        element: <VerifyEmailPending />,
      },
      {
        path: "/forgot-password",
        element: <ForgotPassword />,
      },
      {
        path: "/reset-password",
        element: <ResetPassword />,
      },
      {
        path: "/two-factor-login",
        element: <TwoFactorLogin />,
      },
    ],
  },
  {
    path: "/workspace/invitations/:token/accept",
    element: <AcceptInvitation />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: "/workspace",
            element: <WorkspaceDashboard />,
          },
          {
            path: "/workspace/:id",
            element: <WorkspaceDetails />,
          },
          {
            path: "/account/settings/profile",
            element: <ProfileSettings />,
          },
          {
            path: "workspace/document/:documentId",
            element: <LiveEditor />,
          },
          {
            element: <ProtectedRoute requireSuperAdmin />,
            children: [
              {
                path: "/admin",
                element: <Administration />,
              },
            ],
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={routes} />;
}
