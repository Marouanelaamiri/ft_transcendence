import {
  createBrowserRouter,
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
import ProfileSettings from "./features/user/pages/ProfileSettings";

import ForgotPassword from "./features/auth/pages/ForgotPassword";
import ResetPassword from "./features/auth/pages/ResetPassword";
import TwoFactorLogin from "./features/auth/pages/TwoFactorLogin";
import VerifyEmail from "./features/auth/pages/VerifyEmail";

import DashboardLayout from "./features/workspace/components/DashboardLayout";
import VerifyEmailPending from "./features/auth/pages/VerifyEmailPending";
import ChatPage from "./features/chat/page/ChatPage";
import FriendsPage from "./features/friends/pages/FriendsPage";
import MessagesPage from "./features/chat/page/MessagesPage";
import NotificationsPage from "./features/notifications/pages/NotificationsPage";
import Administration from "./features/admin/page/Administration";

import BannedPage from "./pages/BannedPage";
import LandingPage from "./features/landing/LandingPage";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
const routes = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/privacy-policy",
    element: <PrivacyPolicy />,
  },
  {
    path: "/terms-of-service",
    element: <TermsOfService />,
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
        path: "/forgot-password",
        element: <ForgotPassword />,
      },
      {
        path: "/reset-password",
        element: <ResetPassword />,
      },
      {
        path: "/verify-email",
        element: <VerifyEmail />,
      },
      {
        path: "/two-factor-login",
        element: <TwoFactorLogin />,
      },
      {
        path: "/verify-email-pending",
        element: <VerifyEmailPending />,
      },
    ],
  },
  {
    path: "/banned",
    element: <BannedPage />,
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
            path: "/notifications",
            element: <NotificationsPage />,
          },
          {
            path: "/friends",
            element: <FriendsPage />,
          },
          {
            path: "/messages",
            element: <MessagesPage />,
          },
          {
            path: "/messages/:conversationId",
            element: <ChatPage />,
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
            element: <ProtectedRoute requiredSuperAdmin />,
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
