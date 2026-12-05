import { useAuth } from "../context/AuthContext";
import { Navigate, Outlet } from "react-router-dom";

type ProtectedRouteProps = {
  requiredSuperAdmin?: boolean;
};

export default function ProtectedRoute({
  requiredSuperAdmin = false,
}: ProtectedRouteProps) {
  const {  user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex  min-h-screen items-center justify-center">
        <p className="text-sm text-[#8B95A7]">Checking authentication...</p>;
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.status === "BANNED") {
    return <Navigate to="/banned" replace />;
  }

  if (requiredSuperAdmin && user.globalRole !== "SUPER_ADMIN") {
    return <Navigate to="/workspace" replace />;
  }

  return <Outlet />;
}
