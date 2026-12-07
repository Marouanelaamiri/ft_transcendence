import { useState, type ReactNode } from "react";

type ConfirmActionModalProps = {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  icon: ReactNode;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

export default function ConfirmActionModal({
  title,
  message,
  confirmText,
  cancelText = "Cancel",
  icon,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setIsLoading(true);
    setError("");

    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        className="w-full max-w-sm rounded-2xl border border-[#26303D] bg-[#11171E] p-6 shadow-2xl"
      >
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-400">
            {icon}
          </div>
        </div>

        <h2
          id="confirm-modal-title"
          className="mt-4 text-center text-lg font-semibold text-[#F2F3F7]"
        >
          {title}
        </h2>

        <p className="mt-2 text-center text-sm leading-6 text-[#ABB7C9]">
          {message}
        </p>

        {error && (
          <p role="alert" className="mt-4 text-center text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 rounded-xl border border-[#26303D] px-4 py-2.5 text-sm font-medium text-[#ABB7C9] transition hover:bg-[#202735] hover:text-white disabled:opacity-50"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Processing..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
