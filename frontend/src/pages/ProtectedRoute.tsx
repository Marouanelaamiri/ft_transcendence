import { LogOut, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Navigate, Outlet } from "react-router-dom";

type ProtectedRouteProps = {
  requiredSuperAdmin?: boolean;
};

export default function ProtectedRoute({
  requiredSuperAdmin = false,
}: ProtectedRouteProps) {
  const { logout, user, isAuthenticated, isLoading } = useAuth();
  
  console.log("User status:", user?.status);
  console.log("Ban reason:", user?.banReason);
  console.log("Banned at:", user?.bannedAt);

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
  if (user.status !== "ACTIVE") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D1117] p-6">
        <div className="flex w-full max-w-2xl flex-col items-center gap-4 text-center">
          <div
            className="flex h-20 w-20 items-center justify-center
          rounded-full bg-[#FCA5A5]/10"
          >
            <ShieldAlert size={36} className="text-[#FCA5A5]" />
          </div>

          <h1 className="text-2xl font-semibold text-[#C8D1E1]">
            Account suspended
          </h1>

          <p className="text-sm text-[#8B95A7]">
            Your account has been suspended by a platform administrator.
          </p>

          {user.status === "BANNED" && user.banReason && (
            <div
              className="w-full max-w-md rounded-lg border
    border-[#FCA5A5]/20 bg-[#FCA5A5]/5 p-4"
            >
              <p className="text-sm font-semibold text-[#FCA5A5]">Ban reason</p>

              <p className="mt-2 break-words text-sm text-[#C8D1E1]">
                {user.banReason}
              </p>

              {user.bannedAt && (
                <p className="mt-2 text-xs text-[#8B95A7]">
                  Suspended on: {new Date(user.bannedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          )}

          <p className="text-sm text-[#8B95A7]">
            Please contact the administrator for more information.
          </p>

          <button
            type="button"
            onClick={() => logout()}
            className="mt-1 flex items-center gap-2 rounded-xl
            border border-[#29313D] px-4 py-3 text-sm
            text-[#C8D1E1] hover:bg-[#151C24]
            transition-colors"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (requiredSuperAdmin && user.globalRole !== "SUPER_ADMIN") {
    return <Navigate to="/workspace" replace />;
  }

  return <Outlet />;
}
