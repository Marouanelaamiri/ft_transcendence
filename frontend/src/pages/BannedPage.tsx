import { LogOut, ShieldAlert, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function BannedPage() {
  const { logout } = useAuth();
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

        <p className="text-sm text-[#8B95A7]">
          If you believe this is a mistake, please contact our support team.
        </p>

        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <a
            href="mailto:idrissaskour2@gmail.com?subject=Account%20Suspension"
            className="flex items-center gap-2 rounded-xl
            border border-[#FCA5A5]/20 bg-[#FCA5A5]/10
            px-4 py-3 text-sm text-[#FCA5A5]
            transition-colors hover:bg-[#FCA5A5]/20"
          >
            <Mail size={18} />
            Contact support
          </a>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl
            border border-[#29313D] px-4 py-3 text-sm
            text-[#C8D1E1] transition-colors
            hover:bg-[#151C24] cursor-pointer"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}