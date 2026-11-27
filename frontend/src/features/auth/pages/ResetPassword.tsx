import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../services/authService";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [passwordConf, setPasswordConf] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConf, setShowPasswordConf] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!token) {
      setError("Invalid or missing reset link.");
      return;
    }

    if (!password || !passwordConf) {
      setError("Please fill in all fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== passwordConf) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const data = await resetPassword(token, password);
      setSuccess(data.message);
      setPassword("");
      setPasswordConf("");
      navigate("/login", { replace: true });
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex w-full max-w-md flex-col"
    >
      <div className="mb-10">
        <h2 className="text-3xl font-bold tracking-tight text-[#F2F3F7] md:text-4xl">
          Create a new password.
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
          Choose a strong password to secure your DocFlow account.
        </p>
      </div>

      {!token && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          Invalid or missing reset link. Please request a new one.
        </p>
      )}

      <div className="mb-6 flex flex-col gap-2">
        <label
          htmlFor="password"
          className="text-sm font-medium text-[#F2F3F7]"
        >
          New password
        </label>

        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your new password"
            autoComplete="new-password"
            className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 pr-16 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
          />

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[#ABB7C9] transition hover:text-white"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-2">
        <label
          htmlFor="passwordConf"
          className="text-sm font-medium text-[#F2F3F7]"
        >
          Confirm new password
        </label>

        <div className="relative">
          <input
            type={showPasswordConf ? "text" : "password"}
            name="passwordConf"
            id="passwordConf"
            value={passwordConf}
            onChange={(e) => setPasswordConf(e.target.value)}
            placeholder="Confirm your new password"
            autoComplete="new-password"
            className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 pr-16 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
          />

          <button
            type="button"
            onClick={() => setShowPasswordConf((prev) => !prev)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[#ABB7C9] transition hover:text-white"
          >
            {showPasswordConf ? "Hide" : "Show"}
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

      <button
        type="submit"
        disabled={isLoading || !token || !!success}
        className="mt-2 flex w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:bg-[linear-gradient(135deg,#9168ff,#7048ff)] hover:shadow-purple-900/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? "Resetting password..." : "Reset password"}
      </button>

      <p className="mt-8 text-center text-sm text-[#ABB7C9]">
        Remember your password?{" "}
        <Link
          to="/login"
          className="font-semibold text-[#B99DFF] transition hover:text-[#A88AFF] hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
