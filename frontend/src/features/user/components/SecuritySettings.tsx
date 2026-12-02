import { useState, type FormEvent } from "react";
import { Eye, EyeOff, ShieldCheck, LockKeyhole, UserX } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";

import {
  changeMyPassword,
  setupTwoFactor,
  verifyTwoFactor,
  disableTwoFactor,
  deleteMyAccount,
} from "../services/userService";

import ConfirmActionModal from "../../../components/ConfirmActionModal";

export default function SecuritySettings() {
  const { user, updateUser, logout } = useAuth();

  const isTwoFactorEnabled = user?.twoFactorEnabled ?? false;

  const [qrCode, setQrCode] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [isTwoFactorLoading, setIsTwoFactorLoading] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState("");
  const [twoFactorSuccess, setTwoFactorSuccess] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [showRemoveAccountModal, setShowRemoveAccountModal] = useState(false);

  const navigate = useNavigate();
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState("");

  async function handleDeleteAccount() {
    setDeleteAccountError("");
    setIsDeletingAccount(true);

    try {
      await deleteMyAccount();

      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setDeleteAccountError(
        err instanceof Error ? err.message : "Failed to delete account.",
      );
    } finally {
      setIsDeletingAccount(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setIsChangingPassword(true);

    try {
      await changeMyPassword({
        currentPassword,
        newPassword,
      });

      setSuccess("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update password.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  }

  async function handleEnableTwoFactor() {
    setTwoFactorError("");
    setTwoFactorSuccess("");
    setIsTwoFactorLoading(true);

    try {
      const result = await setupTwoFactor();
      setQrCode(result.qrCode);
    } catch (err) {
      setTwoFactorError(
        err instanceof Error ? err.message : "Failed to start 2FA setup.",
      );
    } finally {
      setIsTwoFactorLoading(false);
    }
  }

  async function handleVerifyTwoFactor() {
    setTwoFactorError("");
    setTwoFactorSuccess("");
    setIsTwoFactorLoading(true);

    try {
      await verifyTwoFactor(twoFactorCode);
      if (user) {
        updateUser({ ...user, twoFactorEnabled: true });
      }
      setQrCode(null);
      setTwoFactorCode("");
      setTwoFactorSuccess("Two-factor authentication enabled successfully.");
    } catch (err) {
      setTwoFactorError(
        err instanceof Error ? err.message : "Invalid verification code.",
      );
    } finally {
      setIsTwoFactorLoading(false);
    }
  }

  async function handleDisableTwoFactor() {
    setTwoFactorError("");
    setTwoFactorSuccess("");
    setIsTwoFactorLoading(true);

    try {
      await disableTwoFactor(twoFactorCode);
      if (user) {
        updateUser({ ...user, twoFactorEnabled: false });
      }
      setTwoFactorCode("");
      setTwoFactorSuccess("Two-factor authentication disabled successfully.");
    } catch (err) {
      setTwoFactorError(
        err instanceof Error ? err.message : "Failed to disable 2FA.",
      );
    } finally {
      setIsTwoFactorLoading(false);
    }
  }

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      {/* TWO-FACTOR AUTHENTICATION */}
      <section className="rounded-2xl border border-[#26303D] bg-[#11171E] p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#382765] text-[#C4AEFF]">
            <ShieldCheck size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-[#F2F3F7]">
              Two-factor authentication
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#ABB7C9]">
              Add an extra layer of security to your account by requiring a
              verification code when signing in.
            </p>

            <div className="mt-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#F2F3F7]">
                  {isTwoFactorEnabled ? "Enabled" : "Disabled"}
                </p>
                <p className="mt-1 text-xs text-[#ABB7C9]">
                  {isTwoFactorEnabled
                    ? "Your account is protected with two-factor authentication."
                    : "Your account is not using two-factor authentication."}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isTwoFactorEnabled}
                disabled={isTwoFactorLoading}
                onClick={
                  isTwoFactorEnabled
                    ? () => setTwoFactorCode("")
                    : handleEnableTwoFactor
                }
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  isTwoFactorEnabled ? "bg-[#8050FF]" : "bg-[#374151]"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                    isTwoFactorEnabled ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </section>
      {qrCode && (
        <div className="mt-6 rounded-xl border border-[#26303D] bg-[#192029] p-5">
          <h3 className="text-sm font-semibold text-[#F2F3F7]">
            Set up your authenticator app
          </h3>

          <p className="mt-2 text-sm text-[#ABB7C9]">
            Scan this QR code with Google Authenticator, Microsoft
            Authenticator, or another compatible app.
          </p>

          <img
            src={qrCode}
            alt="Two-factor authentication QR code"
            className="mx-auto mt-5 h-48 w-48 rounded-lg bg-white p-2"
          />

          <div className="mt-5 flex flex-col gap-2">
            <label className="text-sm font-medium text-[#F2F3F7]">
              Verification code
            </label>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={twoFactorCode}
              onChange={(e) =>
                setTwoFactorCode(e.target.value.replace(/\D/g, ""))
              }
              placeholder="Enter 6-digit code"
              className="w-full rounded-xl border border-[#26303D] bg-[#11171E] px-4 py-3 text-sm text-[#F2F3F7] outline-none focus:border-[#A88AFF]"
            />

            <button
              type="button"
              onClick={handleVerifyTwoFactor}
              disabled={twoFactorCode.length !== 6 || isTwoFactorLoading}
              className="mt-2 rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isTwoFactorLoading ? "Verifying..." : "Verify and enable"}
            </button>
          </div>
        </div>
      )}

      {isTwoFactorEnabled && (
        <div className="mt-6 rounded-xl border border-[#26303D] bg-[#192029] p-5">
          <h3 className="text-sm font-semibold text-[#F2F3F7]">
            Disable two-factor authentication
          </h3>

          <p className="mt-2 text-sm text-[#ABB7C9]">
            Enter the current code from your authenticator app to disable 2FA.
          </p>

          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={twoFactorCode}
            onChange={(e) =>
              setTwoFactorCode(e.target.value.replace(/\D/g, ""))
            }
            placeholder="Enter 6-digit code"
            className="mt-4 w-full rounded-xl border border-[#26303D] bg-[#11171E] px-4 py-3 text-sm text-[#F2F3F7] outline-none focus:border-[#A88AFF]"
          />

          <button
            type="button"
            onClick={handleDisableTwoFactor}
            disabled={twoFactorCode.length !== 6 || isTwoFactorLoading}
            className="mt-4 rounded-xl border border-red-500/30 px-5 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isTwoFactorLoading ? "Disabling..." : "Disable 2FA"}
          </button>
        </div>
      )}

      {twoFactorError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {twoFactorError}
        </div>
      )}

      {twoFactorSuccess && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400"
        >
          {twoFactorSuccess}
        </div>
      )}

      {/* CHANGE PASSWORD */}
      <section className="rounded-2xl border border-[#26303D] bg-[#11171E] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#382765] text-[#C4AEFF]">
            <LockKeyhole size={21} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#F2F3F7]">
              Change password
            </h2>
            <p className="mt-1 text-sm text-[#ABB7C9]">
              Update your password regularly to keep your account secure.
            </p>
          </div>
        </div>

        <form
          onSubmit={handlePasswordSubmit}
          className="mt-6 flex flex-col gap-5"
        >
          {/* CURRENT PASSWORD */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="currentPassword"
              className="text-sm font-medium text-[#F2F3F7]"
            >
              Current password
            </label>

            <div className="relative">
              <input
                id="currentPassword"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 pr-12 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
              />

              <button
                type="button"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                aria-label={
                  showCurrentPassword ? "Hide password" : "Show password"
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#ABB7C9] hover:text-white"
              >
                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* NEW PASSWORD */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="newPassword"
              className="text-sm font-medium text-[#F2F3F7]"
            >
              New password
            </label>

            <div className="relative">
              <input
                id="newPassword"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 pr-12 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
              />

              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? "Hide password" : "Show password"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#ABB7C9] hover:text-white"
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* CONFIRM PASSWORD */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="confirmPassword"
              className="text-sm font-medium text-[#F2F3F7]"
            >
              Confirm new password
            </label>

            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 pr-12 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#ABB7C9] hover:text-white"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
            >
              {error}
            </p>
          )}

          {success && (
            <p
              role="status"
              className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400"
            >
              {success}
            </p>
          )}

          <div className="flex justify-end border-t border-[#26303D] pt-5">
            <button
              type="submit"
              disabled={isChangingPassword}
              className="rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isChangingPassword ? "Updating..." : "Update password"}
            </button>
          </div>
        </form>
      </section>

      {/* REMOVE ACCOUNT */}
      <section className="rounded-2xl border border-[#26303D] bg-[#11171E] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
              <UserX size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-[#F2F3F7]">
                Remove account
              </h2>
              <p className="mt-1 text-sm text-[#ABB7C9]">
                Permanently remove your account and associated data.
              </p>
            </div>
          </div>

          {deleteAccountError && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {deleteAccountError}
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowRemoveAccountModal(true)}
            className="rounded-xl border border-red-500/30 px-5 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
          >
            Remove account
          </button>
        </div>
      </section>

      {showRemoveAccountModal && (
        <ConfirmActionModal
          title="Remove your account?"
          message="Are you sure you want to permanently remove your account? This action cannot be undone."
          confirmText={isDeletingAccount ? "Removing..." : "Confirm removal"}
          icon={<UserX size={26} />}
          onCancel={() => {
            if (!isDeletingAccount) {
              setShowRemoveAccountModal(false);
            }
          }}
          onConfirm={handleDeleteAccount}
        />
      )}
    </div>
  );
}
