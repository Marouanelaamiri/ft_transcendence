import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Camera, UserRound } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import {
  updateMyProfile,
  uploadMyAvatar,
  getMyAvatar,
  deleteMyAvatar,
} from "../services/accountService";


export default function ProfileForm() {
  const { user, accessToken, updateUser, avatarImageUrl, setAvatarImageUrl } =
    useAuth();

  const [name, setName] = useState(user?.name || "");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(
    function () {
      setName(user?.name || "");
    },
    [user],
  );

  function handleUploadClick() {
    fileInputRef.current?.click();
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !accessToken) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPEG, PNG and WebP are allowed.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Maximum image size is 2 MB.");
      return;
    }

    setIsUploading(true);
    setError("");
    setSuccess("");

    try {
      await uploadMyAvatar(accessToken, file);
      const blob = await getMyAvatar(accessToken);
      setAvatarImageUrl(URL.createObjectURL(blob));
      setSuccess("Avatar uploaded successfully.");
    } catch {
      setError("Failed to upload avatar.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  }

  async function handleDeleteAvatar() {
    setError("");
    setSuccess("");
    if (!accessToken) return;

    try {
      await deleteMyAvatar(accessToken);
      setAvatarImageUrl(null);
      setSuccess("Avatar deleted successfully.");
    } catch {
      setError("Failed to delete avatar.");
    }
  }

  function handleDiscard() {
    setName(user?.name || "");
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    if (!accessToken) {
      setError("You must be logged in.");
      return;
    }

    setIsSaving(true);

    try {
      const updatedUser = await updateMyProfile(accessToken, {
        name: name.trim(),
      });

      updateUser(updatedUser);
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
              {avatarImageUrl ? (
                <img
                  src={avatarImageUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : user?.name ? (
                user.name.charAt(0).toUpperCase()
              ) : (
                <UserRound size={30} />
              )}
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
                disabled={isUploading}
                className="mt-3 flex items-center gap-2 rounded-lg border border-[#26303D] px-3 py-2 text-sm text-[#F2F3F7]"
              >
                <Camera size={16} />
                {isUploading ? "Uploading..." : "Upload photo"}
              </button>

              {avatarImageUrl && (
                <button
                  type="button"
                  onClick={handleDeleteAvatar}
                  className="mt-2 flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
                >
                  Remove photo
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
