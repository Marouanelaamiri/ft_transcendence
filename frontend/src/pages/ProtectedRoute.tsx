import { User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Navigate, Outlet } from "react-router-dom";

type ProtectedRouteProps = {
  requiredSuperAdmin?: boolean,
}

export default function ProtectedRoute({requiredSuperAdmin = false}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <p>Checking authentication...</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredSuperAdmin && (user?.globalRole !== "SUPER_ADMIN" && user?.status !== "ACTIVE")){
    return <Navigate to="/workspace"  replace/>;
  }

  return <Outlet />;
}
