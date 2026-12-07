import { useEffect, useState } from "react";
import { AdminUser } from "../types/admin.types";
import { API_BASE_URL } from "../../workspace/config/api";
import defaultAvatar from "../../../assets/default-avatar.png";
import {
  banUser,
  getUserById,
  getUsers,
  unBanUser,
  deleteUser,
} from "../services/adminService";
import { Ban, Eye, Search, Trash2, Users } from "lucide-react";
import AdminUserDetails from "./AdminUserDetails";

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  /// states to ban user
  const [userToBan, setUserToBan] = useState<AdminUser | null>(null);
  const [banReason, setBanReason] = useState("");
  const [isBanning, setIsBanning] = useState(false);
  const [banError, setBanError] = useState<string | null>(null);

  /// states to delete user
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleUserUpdate(updatedUser: AdminUser) {
    setUsers((previousUsers) =>
      previousUsers.map((user) =>
        user.id === updatedUser.id ? updatedUser : user,
      ),
    );
  }

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      user.email.trim().toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    async function fetchUsers() {
      try {
        const users = await getUsers();
        setUsers(users);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Failed to load users",
        );
      } finally {
        setIsLoading(false);
      }
    }
    fetchUsers();
  }, []);

  async function handleBanUser() {
    if (!userToBan || !banReason.trim() || isBanning) {
      return;
    }

    setIsBanning(true);
    setBanError(null);

    try {
      await banUser(userToBan.id, banReason.trim());

      const updatedUser = await getUserById(userToBan.id);

      handleUserUpdate(updatedUser);

      setUserToBan(null);
      setBanReason("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to ban user");
    } finally {
      setIsBanning(false);
    }
  }

  async function handleUnbanUser(id: string) {
    try {
      await unBanUser(id);

      const updatedUser = await getUserById(id);

      handleUserUpdate(updatedUser);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to unban user");
    }
  }

  async function handleDeleteUser() {
    if (!userToDelete || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteUser(userToDelete.id);

      setUsers((previousUsers) =>
        previousUsers.filter((user) => user.id != userToDelete.id),
      );

      if (selectedUserId === userToDelete.id) {
        setSelectedUserId(null);
      }
      setUserToDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Failed to delete user",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    <div>
      return <p className="text-[[#8B95A7]">Loading users....</p>
    </div>;
  }
  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  if (users.length === 0) {
    return <p className="text-[#8B95A7]">No users found.</p>;
  }
  return (
    <div>
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-[#C8D1E1]">
          User Management
        </h2>

        <p className="mt-1 text-sm text-[#8B95A7]">
          View and manage all platform users.
        </p>
      </div>

      <div className="relative mb-5 max-w-sm">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8B95A7]"
        />

        <input
          type="text"
          placeholder="Search by name or email..."
          aria-label="Search users"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-[#29313D]
      bg-[#151C24] py-3 pl-10 pr-4 text-sm
      text-[#C8D1E1] outline-none focus:border-[#A88AFF]"
        />
      </div>

      <div className="w-full overflow-x-auto rounded-2xl border border-[#29313D]">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead className="bg-[#151C24] border-b border-[#29313D] text-[#C8D1E1]">
            <tr>
              <th className="p-4 font-medium">User</th>
              <th className="p-4 font-medium">Global role</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredUsers.map((user) => (
              <tr
                key={user.id}
                className="border-b border-[#29313D] last:border-b-0 hover:bg-[#151C24]"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        user.avatarUrl
                          ? `${API_BASE_URL}/uploads/avatars/${user.avatarUrl}`
                          : defaultAvatar
                      }
                      alt={user.name}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.getAttribute("src") !== defaultAvatar) {
                          img.src = defaultAvatar;
                        }
                      }}
                      className="size-10 shrink-0 rounded-full
                 border border-[#354151] object-cover"
                    />

                    <div className="min-w-0">
                      <p className="font-semibold text-[#C8D1E1]">
                        {user.name}
                      </p>

                      <p className="text-sm text-[#8B95A7]">{user.email}</p>
                    </div>
                  </div>
                </td>

                <td className="p-4">
                  <span
                    className={
                      user.globalRole === "SUPER_ADMIN"
                        ? "text-[#A88AFF]"
                        : "text-[#C8D1E1]"
                    }
                  >
                    {user.globalRole}
                  </span>
                </td>

                <td className="p-4">
                  <span
                    className={`inline-block rounded-md px-2 text-xs font-semibold ${
                      user.status === "ACTIVE"
                        ? "bg-[#16352C] text-[#6EE7B7]"
                        : user.status === "BANNED"
                          ? "bg-[#412B32] text-[#FCA5A5]"
                          : "bg-[#29313D] text-[#8B95A7]"
                    }`}
                  >
                    {user.status}
                  </span>
                </td>

                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedUserId(user.id)}
                      type="button"
                      title="View user"
                      aria-label="View user"
                      className="rounded-lg border border-[#303B4A] bg-[#19212C]
                      p-2.5 text-[#C8D1E1] hover:bg-[#26303D]"
                    >
                      <Eye size={18} />
                    </button>
                    {user.globalRole !== "SUPER_ADMIN" && (
                      <>
                        <button
                          onClick={() => {
                            if (user.status === "ACTIVE") {
                              setUserToBan(user);
                              setBanReason("");
                              setBanError(null);
                            } else if (user.status === "BANNED") {
                              handleUnbanUser(user.id);
                            }
                          }}
                          type="button"
                          className="rounded-lg border border-[#303B4A] bg-[#19212C]
                          px-3 py-2.5 text-[#C8D1E1] hover:bg-[#26303D]"
                        >
                          {user.status === "ACTIVE" ? "Ban" : "Unban"}
                        </button>

                        <button
                          onClick={() => {
                            setUserToDelete(user);
                            setDeleteError(null);
                          }}
                          type="button"
                          title="Delete user"
                          aria-label="Delete user"
                          className="rounded-lg border border-[#303B4A] bg-[#19212C] p-2.5 text-[#C8D1E1] hover:text-red-400"
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={4} className="p-10">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <Users size={40} className="text-[#8B95A7]" />
                    <h3 className="font-medium text-[#C8D1E1]">
                      No users found
                    </h3>

                    <p className="text-sm text-[#8B95A7]">
                      {filteredUsers.length === 0
                        ? "No users have registered on the platform yet."
                        : "No users match your search."}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedUserId && (
        <AdminUserDetails
          key={selectedUserId}
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}

      {userToBan && (
        <div
          className="fixed inset-0 z-50 flex items-center
    justify-center bg-black/60 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Ban user"
            className="w-full max-w-md rounded-xl border
        border-[#29313D] bg-[#151C24] p-6"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="rounded-lg bg-[#412B32] p-3">
                <Ban size={22} className="text-red-400" />
              </div>

              <h2 className="text-xl font-semibold text-[#C8D1E1]">Ban user</h2>
            </div>

            <p className="text-sm text-[#C8D1E1]">
              Are you sure you want to ban{" "}
              <span className="font-semibold">{userToBan.name}</span>?
            </p>

            <p className="mt-2 text-sm text-[#8B95A7]">
              The user will lose access to the platform until their account is
              unbanned.
            </p>

            <label
              htmlFor="banReason"
              className="block mt-5 mb-2 text-sm text-[#C8D1E1]"
            >
              Ban reason
            </label>

            <textarea
              id="banReason"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Enter the ban reason..."
              rows={4}
              maxLength={50}
              disabled={isBanning}
              className="w-full rounded-lg border border-[#29313D]
          bg-[#0D1117] p-3 text-sm text-[#C8D1E1]
          outline-none focus:border-[#A88AFF]"
            />

            <p className="mt-1 text-right text-xs text-[#8B95A7]">
              {banReason.length}/50
            </p>

            {banError && (
              <p className="mt-2 text-sm text-red-400">{banError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isBanning}
                onClick={() => setUserToBan(null)}
                className="rounded-lg border border-[#29313D]
            bg-[#19212C] px-4 py-2 text-sm text-[#C8D1E1]
            disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleBanUser}
                disabled={isBanning || !banReason.trim()}
                className="rounded-lg bg-red-600 px-4 py-2
            text-sm font-medium text-white hover:bg-red-700
            disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isBanning ? "Banning..." : "Ban user"}
              </button>
            </div>
          </div>
        </div>
      )}

      {userToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center
    justify-center bg-black/60 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delete user"
            className="w-full max-w-md rounded-xl border
        border-[#29313D] bg-[#151C24] p-6"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="rounded-lg bg-[#412B32] p-3">
                <Trash2 size={22} className="text-red-400" />
              </div>

              <h2 className="text-xl font-semibold text-[#C8D1E1]">
                Delete user
              </h2>
            </div>

            <p className="text-sm text-[#C8D1E1]">
              Are you sure you want to delete{" "}
              <span className="font-semibold">{userToDelete.name}</span>?
            </p>

            <p className="mt-3 text-sm text-[#8B95A7] leading-relaxed">
              This account will be permanently deleted and the user will be
              removed from all workspaces. Existing workspaces and documents
              will be preserved.
            </p>

            <p className="mt-3 text-sm text-red-400">
              This action cannot be undone.
            </p>

            {deleteError && (
              <p className="mt-3 text-sm text-red-400">{deleteError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setUserToDelete(null)}
                className="rounded-lg border border-[#29313D]
            bg-[#19212C] px-4 py-2 text-sm
            text-[#C8D1E1] hover:bg-[#26303D]
            disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={isDeleting}
                className="rounded-lg bg-red-600 px-4 py-2
            text-sm font-medium text-white
            hover:bg-red-700 disabled:opacity-50
            disabled:cursor-not-allowed"
              >
                {isDeleting ? "Deleting..." : "Delete user"}
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="mt-2 text-sm text-[#8B95A7]">
        {filteredUsers.length} of {users.length} users
      </p>
    </div>
  );
}
