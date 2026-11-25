import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { resendVerification } from "../services/authService";
import { Mail } from "lucide-react";

export default function VerifyEmailPending() {
  const location = useLocation();
  const email = location.state?.email as string | undefined;

  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleResend() {
    if (!email || isSending || cooldown > 0) return;

    setIsSending(true);
    setMessage("");
    setError("");

    try {
      await resendVerification(email);
      setMessage(
        "If your account needs verification, a new email has been sent.",
      );
      setCooldown(60);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to resend verification email.",
      );
    } finally {
      setIsSending(false);
    }
  }

  if (!email) {
    return (
      <div className="flex w-full max-w-md flex-col">
        <div className="mb-10">
          <h2 className="text-3xl font-bold tracking-tight text-[#F2F3F7] md:text-4xl">
            Verification required.
          </h2>

          <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
            Please register again to receive your verification email.
          </p>
        </div>

        <Link
          to="/register"
          className="flex w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:bg-[linear-gradient(135deg,#9168ff,#7048ff)] hover:shadow-purple-900/30"
        >
          Create an account
        </Link>

        <p className="mt-8 text-center text-sm text-[#ABB7C9]">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-[#B99DFF] transition hover:text-[#A88AFF] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col">
      <div className="mb-10 flex flex-col items-center text-center">
        {/* Mail icon */}
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#A88AFF]/20 bg-[#A88AFF]/10">
          <Mail size={30} className="text-[#B99DFF]" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-[#F2F3F7] md:text-4xl">
          Check your email.
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
          We sent a verification link to
        </p>

        <p className="mt-2 break-all text-sm font-semibold text-[#B99DFF]">
          {email}
        </p>
      </div>

      {/* Next step */}
      <div className="mb-6 rounded-xl border border-[#26303D] bg-[#192029] p-4">
        <h3 className="mb-2 text-sm font-semibold text-[#F2F3F7]">Next step</h3>

        <p className="text-sm leading-6 text-[#ABB7C9]">
          Open your inbox and click the verification link to activate your
          account. Once verified, you can sign in.
        </p>
      </div>

      {/* Spam reminder */}
      <div className="mb-6 rounded-xl border border-[#26303D] bg-[#192029] p-4">
        <p className="text-sm leading-6 text-[#ABB7C9]">
          Didn't receive the email? Check your spam or junk folder. Sometimes
          verification emails take a few minutes to arrive.
        </p>
      </div>

      {/* Resend verification email */}
      <button
        type="button"
        onClick={handleResend}
        disabled={isSending || cooldown > 0}
        className={`flex w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:bg-[linear-gradient(135deg,#9168ff,#7048ff)] hover:shadow-purple-900/30 ${
          isSending || cooldown > 0 ? "cursor-not-allowed opacity-60" : ""
        }`}
      >
        {isSending
          ? "Sending..."
          : cooldown > 0
            ? `Resend in ${cooldown}s`
            : "Resend verification email"}
      </button>

      {message && (
        <p className="mt-3 text-center text-sm text-emerald-400">{message}</p>
      )}

      {error && (
        <p className="mt-3 text-center text-sm text-red-400">{error}</p>
      )}

      {!message && !error && (
        <p className="mt-3 text-center text-xs text-[#778397]">
          You can request a new verification email if you haven't received the
          previous one.
        </p>
      )}

      {/* Back to login */}
      <p className="mt-8 flex justify-center gap-2 text-sm text-[#ABB7C9]">
        Already verified?
        <Link
          to="/login"
          className="font-semibold text-[#B99DFF] transition hover:text-[#A88AFF] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
