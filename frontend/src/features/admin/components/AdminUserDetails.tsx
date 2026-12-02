import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getUserById } from "../services/adminService";
import type { AdminUser } from "../types/admin.types";
import { API_BASE_URL } from "../../workspace/config/api";
import defaultAvatar from "../../../assets/default-avatar.png";

type AdminUserDetailsProps = {
  userId: string;
  onClose: () => void;
};

export default function AdminUserDetails({
  userId,
  onClose,
}: AdminUserDetailsProps) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchUser() {
      try {
        const data = await getUserById(userId);
        setUser(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to retrieve user",
        );
      } finally {
        setIsLoading(false);
      }
    }

    fetchUser();
  }, [userId]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center
      justify-center bg-black/60 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="User details"
        className="w-full max-w-lg max-h-[90vh]
          overflow-y-auto rounded-xl border
          border-[#29313D] bg-[#151C24] p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-[#C8D1E1]">User details</h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close user details"
            className="text-[#8B95A7] hover:text-white"
          >
            <X size={22} />
          </button>
        </div>

        {isLoading && <p className="text-[#8B95A7]">Loading user...</p>}

        {error && <p className="text-red-400">{error}</p>}

        {!isLoading && !error && user && (
          <div className="text-[#C8D1E1]">
            <td className="p-4">
              <div className="flex items-center gap-3">
                <img
                  src={
                    user.status !== "DELETED" && user.avatarUrl
                      ? `${API_BASE_URL}/uploads/avatars/${user.avatarUrl}`
                      : defaultAvatar
                  }
                  alt={user.name}
                  className="size-10 shrink-0 rounded-full
                 border border-[#354151] object-cover"
                />

                <div className="min-w-0">
                  <p className="font-semibold text-[#C8D1E1]">{user.name}</p>

                  <p className="text-sm text-[#8B95A7]">
                    {user.status === "DELETED"
                      ? "Anonymized account"
                      : user.email}
                  </p>
                </div>
              </div>
            </td>

            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-lg border
                border-[#29313D] bg-[#0D1117] p-4"
              >
                <p className="text-sm text-[#8B95A7]">Global role</p>
                <p className="mt-2 font-semibold">{user.globalRole}</p>
              </div>

              <div
                className="rounded-lg border
                border-[#29313D] bg-[#0D1117] p-4"
              >
                <p className="text-sm text-[#8B95A7]">Account status</p>
                <p className="mt-2 font-semibold">{user.status}</p>
              </div>

              <div
                className="rounded-lg border
                border-[#29313D] bg-[#0D1117] p-4"
              >
                <p className="text-sm text-[#8B95A7]">Email verified</p>
                <p className="mt-2 font-semibold">
                  {user.status === "DELETED"
                    ? "Not applicable"
                    : user.emailVerified
                      ? "Yes"
                      : "No"}
                </p>
              </div>

              <div
                className="rounded-lg border
                border-[#29313D] bg-[#0D1117] p-4"
              >
                <p className="text-sm text-[#8B95A7]">Account ID</p>
                <p className="mt-2 text-xs break-all">{user.id}</p>
              </div>
            </div>

            {user.status === "BANNED" && (
              <div
                className="mt-5 rounded-lg border
                border-red-900 bg-[#412B32] p-4"
              >
                <h4 className="font-semibold text-red-300">Ban information</h4>

                <p className="mt-2 text-sm">Reason: {user.banReason}</p>

                {user.bannedAt && (
                  <p className="mt-2 text-sm">
                    Banned at: {new Date(user.bannedAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            {user.status === "DELETED" && (
              <div
                className="mt-5 rounded-lg border
                border-[#29313D] bg-[#0D1117] p-4"
              >
                <h4 className="font-semibold">Deleted account</h4>

                <p className="mt-2 text-sm text-[#8B95A7]">
                  This account has been anonymized.
                </p>

                {user.deletedAt && (
                  <p className="mt-2 text-sm">
                    Deleted at: {new Date(user.deletedAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
