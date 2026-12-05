import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { registerUser } from "../services/authService";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConf, setPasswordConf] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConf, setShowPasswordConf] = useState(false);
  const navigate = useNavigate();

  useEffect(
    function () {
      if (isAuthenticated) navigate("/workspace", { replace: true });
    },
    [isAuthenticated, navigate],
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim() || !email.trim() || !password || !passwordConf) {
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

    try {
      const response = await registerUser(name.trim(), email.trim(), password);

      // First registration: email sent successfully
      if (response.status === "REGISTRATION_SUCCESS") {
        navigate("/verify-email-pending", {
          replace: true,
          state: { email: email.trim() },
        });
        return;
      }

      // Second registration: account exists but email isn't verified
      if (response.status === "EMAIL_NOT_VERIFIED") {
        setError(
          "An account with this email already exists but is not verified. Please go to Login to request another verification email.",
        );
        return;
      }

      // Account already verified
      if (response.status === "EMAIL_ALREADY_VERIFIED") {
        setError(
          "This email is already registered and verified. Please go to Login.",
        );
        return;
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong.");
      }
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex w-full max-w-md flex-col"
    >
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight text-[#F2F3F7] md:text-4xl">
          Create your account.
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
          Start using DocFlow today.
        </p>
      </div>

      {/* Name */}
      <div className="mb-5 flex flex-col gap-2">
        <label htmlFor="name" className="text-sm font-medium text-[#F2F3F7]">
          Full name
        </label>
        <input
          type="text"
          name="name"
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          autoComplete="name"
          className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
        />
      </div>

      {/* Email */}
      <div className="mb-5 flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-medium text-[#F2F3F7]">
          Email address
        </label>

        <input
          type="email"
          name="email"
          id="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
        />
      </div>

      {/* Password */}
      <div className="mb-6 flex flex-col gap-2">
        <label
          htmlFor="password"
          className="text-sm font-medium text-[#F2F3F7]"
        >
          Password
        </label>

        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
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

      {/* Confirm password */}
      <div className="mb-6 flex flex-col gap-2">
        <label
          htmlFor="passwordConf"
          className="text-sm font-medium text-[#F2F3F7]"
        >
          Confirm password
        </label>

        <div className="relative">
          <input
            type={showPasswordConf ? "text" : "password"}
            name="passwordConf"
            id="passwordConf"
            value={passwordConf}
            onChange={(e) => setPasswordConf(e.target.value)}
            placeholder="Confirm your password"
            autoComplete="confirm-password"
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

      {/* Error message */}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {error}
        </p>
      )}

      {/* Success message */}
      {success && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400"
        >
          {success}
        </p>
      )}

      {/* Submit button */}
      <button
        type="submit"
        className="mt-2 flex w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:bg-[linear-gradient(135deg,#9168ff,#7048ff)] hover:shadow-purple-900/30"
      >
        Create account
      </button>

      {/* Login link */}
      <p className="mt-8 text-center text-sm text-[#ABB7C9]">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-[#B99DFF] transition hover:text-[#A88AFF] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
