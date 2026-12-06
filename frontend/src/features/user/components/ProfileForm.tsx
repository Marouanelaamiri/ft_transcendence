import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import { Camera } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";

import {
  updateMyProfile,
  uploadMyAvatar,
  deleteMyAvatar,
} from "../services/userService";

import { API_BASE_URL } from "../../workspace/config/api";
import defaultAvatar from "../../../assets/default-avatar.png";

export default function ProfileForm() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [selectedAvatar, setSelectedAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [shouldDeleteAvatar, setShouldDeleteAvatar] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(
    function () {
      setName(user?.name || "");
    },
    [user?.name],
  );

  useEffect(() => {
    if (!selectedAvatar) {
      setAvatarPreview(null);
      return;
    }

    const previewUrl = URL.createObjectURL(selectedAvatar);
    setAvatarPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedAvatar]);

  function handleUploadClick() {
    fileInputRef.current?.click();
  }

  function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPEG, PNG and WebP are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Maximum image size is 2 MB.");
      e.target.value = "";
      return;
    }

    setSelectedAvatar(file);
    setShouldDeleteAvatar(false);
    setError("");
    setSuccess("Photo selected. Click Save Changes to apply it.");

    e.target.value = "";
  }

  function handleDeleteAvatar() {
    setError("");
    setSuccess("");

    if (shouldDeleteAvatar) {
      // Cancel the pending removal.
      setShouldDeleteAvatar(false);
      return;
    }

    // Cancel a newly selected image and mark the current one for removal.
    setSelectedAvatar(null);
    setShouldDeleteAvatar(Boolean(user?.avatarUrl));
  }

  function handleDiscard() {
    setName(user?.name || "");
    setSelectedAvatar(null);
    setShouldDeleteAvatar(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setError("");
    setSuccess("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Name cannot be empty.");
      return;
    }

    const nameChanged = trimmedName !== (user?.name || "");
    const avatarChanged = selectedAvatar !== null || shouldDeleteAvatar;

    if (!nameChanged && !avatarChanged) {
      setSuccess("No changes to save.");
      return;
    }

    setIsSaving(true);

    try {
      // Update the name only when it has changed.
      if (nameChanged) {
        const updatedUser = await updateMyProfile({
          name: trimmedName,
        });

        updateUser({ name: updatedUser.name });
      }

      // Upload the selected image when Save Changes is clicked.
      if (selectedAvatar) {
        const result = await uploadMyAvatar(selectedAvatar);

        updateUser({
          avatarUrl: result.avatarUrl,
        });
      }
      // Delete the current image only when Save Changes is clicked.
      else if (shouldDeleteAvatar) {
        await deleteMyAvatar();

        updateUser({
          avatarUrl: null,
        });
      }

      setSelectedAvatar(null);
      setShouldDeleteAvatar(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl">
      <div className="rounded-2xl border border-[#26303D] bg-[#11171E] p-6 sm:p-8">
        <div className="border-b border-[#26303D] pb-6">
          <h2 className="text-lg font-semibold text-[#F2F3F7]">
            Profile information
          </h2>
          <p className="mt-1 text-sm text-[#ABB7C9]">
            Update your profile photo and personal details.
          </p>

          <div className="mt-6 flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#382765] text-2xl font-semibold text-[#C4AEFF]">
              <img
                src={
                  avatarPreview ||
                  (shouldDeleteAvatar
                    ? defaultAvatar
                    : user?.avatarUrl
                      ? `${API_BASE_URL}/uploads/avatars/${user.avatarUrl}`
                      : defaultAvatar)
                }
                alt="Profile"
                className="h-full w-full object-cover"
              />
            </div>

            <div>
              <p className="text-sm font-medium text-[#F2F3F7]">
                Profile photo
              </p>
              <p className="mt-1 text-xs text-[#ABB7C9]">
                Your profile picture.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={handleUploadClick}
                disabled={isSaving}
                className="mt-3 flex items-center gap-2 rounded-lg border border-[#26303D] px-3 py-2 text-sm text-[#F2F3F7]"
              >
                <Camera size={16} />
                Choose photo
              </button>

              {(user?.avatarUrl || selectedAvatar || shouldDeleteAvatar) && (
                <button
                  type="button"
                  onClick={handleDeleteAvatar}
                  disabled={isSaving}
                  className="mt-2 flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                >
                  {shouldDeleteAvatar ? "Undo removal" : "Remove photo"}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 pt-6">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="profileName"
              className="text-sm font-medium text-[#F2F3F7]"
            >
              Display name
            </label>
            <input
              id="profileName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="profileEmail"
              className="text-sm font-medium text-[#F2F3F7]"
            >
              Email address
            </label>
            <input
              id="profileEmail"
              type="email"
              value={user?.email || ""}
              disabled
              className="w-full cursor-not-allowed rounded-xl border border-[#26303D] bg-[#151B23] px-4 py-3 text-sm text-[#778397] outline-none"
            />
            <p className="text-xs text-[#778397]">
              Email address cannot be changed here.
            </p>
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
        <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-[#26303D] pt-6">
          <button
            type="button"
            onClick={handleDiscard}
            disabled={isSaving}
            className="rounded-xl border border-[#26303D] px-5 py-2.5 text-sm font-medium text-[#ABB7C9] transition hover:bg-[#202735] hover:text-white disabled:opacity-50"
          >
            Discard changes
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
