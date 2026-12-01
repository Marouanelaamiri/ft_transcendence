import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  PanelsTopLeft,
  MessageCircle,
  Bell,
  Settings,
  X,
  FileText,
  ShieldCheck,
  LogOut,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import { useState, useSyncExternalStore } from "react";
import {
  getRecentDocumentsSnapshot,
  parseRecentDocuments,
  subscribeToRecentDocuments,
} from "../../documents/components/utils/recentDocuments";
import { API_BASE_URL } from "../config/api";

import defaultAvatar from "../../../assets/default-avatar.png";

type SidebarProps = {
  title: string;
  isSidebarOpen: boolean;
  onClose?: () => void;
};

export default function Sidebar({
  title,
  isSidebarOpen,
  onClose,
}: SidebarProps) {
  //aykassim :
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

  async function handleLogout() {
    setShowLogoutModal(false);
    setIsAccountMenuOpen(false);

    await logout();
    navigate("/login", { replace: true });
  }
  ////////////

  //added by malaamir
  const snapshot = useSyncExternalStore(subscribeToRecentDocuments, () =>
    getRecentDocumentsSnapshot(user?.id),
  );
  const recentDocuments = parseRecentDocuments(snapshot);
  //end

  const isSuperAdmin =
    user?.globalRole === "SUPER_ADMIN" && user?.status === "ACTIVE";
  return (
    <>
      <aside
        id="docflow-sidebar"
        className={`
         flex flex-col
          w-[220px] h-full shrink-0
          box-border px-[14px] py-5
          bg-linear-to-br from-[#111820] to-[#0F151B]
          border-r border-[#26303D]
          overflow-y-auto
          max-[900px]:w-full
          max-[900px]:h-auto
          max-[900px]:border-r-0
          max-[900px]:border-b
          max-[900px]:overflow-visible
          ${isSidebarOpen ? "max-[900px]:flex" : "max-[900px]:hidden"}
      `}
      >
        {/* LOGO */}
        <div className="mb-8 flex  items-center gap-3">
          <Link
            to="/workspace"
            onClick={onClose}
            className="flex items-center gap-3 no-underline"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#382765] text-sm font-bold text-[#C4AEFF]">
              DF
            </span>
            <span className="text-lg font-semibold text-[#F2F3F7]">
              {title}
            </span>
          </Link>
          <button
            type="button"
            className="ml-auto hidden max-[900px]:inline-flex size-8 items-center justify-center rounded-lg text-[#ABB7C9] hover:bg-[#242C39]"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* NAVIGATION */}
        <nav className="flex flex-col gap-1" aria-label="Main navigation">
          <NavLink
            to="/workspace"
            className={({ isActive }) => `
          flex items-center gap-3
          rounded-lg px-3 py-2.5 text-sm
          transition-colors duration-200
          ${
            isActive
              ? "bg-[#2B2358] text-[#F0EAFF]"
              : "text-[#C8D1E1] hover:bg-[#1E2734]"
          }
        `}
          >
            <PanelsTopLeft size={18} />
            <span>My Workspaces</span>
          </NavLink>

          <NavLink
            to="/messages"
            onClick={onClose}
            className={({ isActive }) => `
            flex items-center gap-3 rounded-lg
            px-3 py-2.5 text-sm
            transition-colors duration-200
            ${
              isActive
                ? "bg-[#2B2358] text-[#F0EAFF]"
                : "text-[#C8D1E1] hover:bg-[#1E2734]"
            }
          `}
          >
            <MessageCircle size={18} />
            <span>Messages</span>
          </NavLink>

          <NavLink
            to="/notifications"
            onClick={onClose}
            className={({ isActive }) => `
            flex items-center gap-3 rounded-lg
            px-3 py-2.5 text-sm
            transition-colors duration-200
            ${
              isActive
                ? "bg-[#2B2358] text-[#F0EAFF]"
                : "text-[#C8D1E1] hover:bg-[#1E2734]"
            }
          `}
          >
            <Bell size={18} />
            <span>Notifications</span>
          </NavLink>

          {isSuperAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `
          flex items-center gap-3
          rounded-lg px-3 py-2.5 text-sm
          transition-colors duration-200
          ${
            isActive
              ? "bg-[#2B2358] text-[#F0EAFF]"
              : "text-[#C8D1E1] hover:bg-[#1E2734]"
          }
        `}
            >
              <ShieldCheck size={18} />
              Administration
            </NavLink>
          )}
        </nav>

        {/* START: malaamir — Recent documents */}
        {user && (
          <nav
            aria-label="Recent documents"
            className="mb-5 mt-5 border-t border-[#26303D] pt-4"
          >
            <h2 className="px-3 pb-2 text-xs font-semibold text-[#ABB7C9]">
              Recent documents
            </h2>
            {recentDocuments.length === 0 ? (
              <p className="px-3 text-xs text-[#ABB7C9]">
                Open a document to see it here.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {recentDocuments.map((document) => (
                  <li key={document.id}>
                    <NavLink
                      to={`/workspace/document/${encodeURIComponent(document.id)}`}
                      end
                      onClick={onClose}
                      title={document.title}
                      className={({ isActive }) =>
                        `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                          isActive
                            ? "bg-[#2B2358] text-[#F0EAFF]"
                            : "text-[#C8D1E1] hover:bg-[#1E2734]"
                        }`
                      }
                    >
                      <FileText
                        size={16}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 truncate">
                        {document.title || "Untitled"}
                      </span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </nav>
        )}

        {/* END: malaamir — Recent documents */}

        {/* PROFILE */}
        {/* START : aykassim the profile part */}
        {/* ACCOUNT MENU */}
        <div className="mt-auto relative border-t border-[#26303D] pt-3">
          {/* Profile trigger */}
          <button
            type="button"
            onClick={() => setIsAccountMenuOpen((prev) => !prev)}
            aria-expanded={isAccountMenuOpen}
            aria-haspopup="menu"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-[#1E2734]"
          >
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#382765]">
              <img
                src={
                  user?.avatarUrl
                    ? `${API_BASE_URL}/uploads/avatars/${user.avatarUrl}`
                    : defaultAvatar
                }
                alt="Profile"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-[#F2F3F7]">
                {user?.name || "My Account"}
              </span>
              <span className="block truncate text-xs text-[#ABB7C9]">
                {user?.email || "No email available"}
              </span>
            </div>

            <span className="text-xs text-[#ABB7C9]">
              {isAccountMenuOpen ? "▲" : "▼"}
            </span>
          </button>

          {/* Dropdown menu */}
          {isAccountMenuOpen && (
            <div
              role="menu"
              className="absolute bottom-full left-0 mb-2 w-full overflow-hidden rounded-xl border border-[#26303D] bg-[#171E27] p-1.5 shadow-xl"
            >
              {/* Stting */}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  navigate("/account/settings/profile");
                  onClose?.();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#C8D1E1] transition hover:bg-[#242E3B] hover:text-white"
              >
                <Settings size={18} />
                <span>Settings</span>
              </button>

              <div className="my-1 border-t border-[#26303D]" />

              {/* Logout */}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  setShowLogoutModal(true);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-400 transition hover:bg-red-500/10"
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
        {/* END */}
      </aside>
      {/* LOGOUT CONFIRMATION */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-sm rounded-2xl border border-[#26303D] bg-[#11171E] p-6 shadow-2xl"
          >
            <div className="flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-400">
                <LogOut size={26} />
              </div>
            </div>

            <h2
              id="logout-title"
              className="mt-4 text-center text-lg font-semibold text-[#F2F3F7]"
            >
              Logout
            </h2>

            <p className="mt-2 text-center text-sm leading-6 text-[#ABB7C9]">
              Are you sure you want to logout? You will need to sign in again to
              access your account.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 rounded-xl border border-[#26303D] px-4 py-2.5 text-sm font-medium text-[#ABB7C9] transition hover:bg-[#202735] hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
