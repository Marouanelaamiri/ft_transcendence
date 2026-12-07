import { LogOut, Mail, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function BannedPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0D1117] p-6">
      <div className="flex w-full max-w-2xl flex-col items-center gap-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FCA5A5]/10">
          <ShieldAlert size={36} className="text-[#FCA5A5]" />
        </div>

        <h1 className="text-2xl font-semibold text-[#C8D1E1]">
          Account suspended
        </h1>

        <p className="text-sm text-[#8B95A7]">
          Your account has been suspended by a platform administrator.
        </p>

        {user?.banReason && (
          <div className="w-full max-w-md rounded-lg border border-[#FCA5A5]/20 bg-[#FCA5A5]/5 p-4">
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

        <div className="flex flex-row items-center justify-center gap-3 mt-2">
          <a
            href="mailto:docflow@support.com?subject=Account%20Suspension%20Appeal"
            className="flex items-center gap-2 rounded-xl border border-[#FCA5A5]/20 bg-[#FCA5A5]/10 px-4 py-3 text-sm font-medium text-[#FCA5A5] transition-colors hover:bg-[#FCA5A5]/20"
          >
            <Mail size={18} />
            Contact support
          </a>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-1 flex items-center gap-2 rounded-xl border border-[#29313D] px-4 py-3 text-sm text-[#C8D1E1] transition-colors hover:bg-[#151C24]"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
