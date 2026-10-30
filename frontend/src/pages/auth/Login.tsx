import { FormEvent, useEffect, useState } from "react";

// [START]  iaskour imports : i added useSearchParams to get the token from the url
import { Link, useNavigate, useSearchParams } from "react-router-dom";
/// [END]  iaskour imports

import { useAuth } from "../../context/AuthContext";
import { API_BASE_URL } from "../../features/workspace/config/api";

export default function Login() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const { authFailure, isLoading, loginSuccess, startAuth, isAuthenticated } =
    useAuth();
  const navigate = useNavigate();

  /// [START]  iaskour code : i added useSearchParams to get the token from the url
  const [searchParams] = useSearchParams();

  const requestedPath = searchParams.get("next");

  const destination =
    requestedPath &&
    /^\/workspace\/invitations\/[0-9a-f-]{36}\/accept$/i.test(requestedPath)
      ? requestedPath
      : "/workspace";
  /// [END]  iaskour code

  ///[START]  iaskour code : i added useEffect to redirect the user to the requested path after login
  useEffect(() => {
    if (isAuthenticated) {
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, navigate, destination]);
  // useEffect(
  //   function () {
  //     if (isAuthenticated) navigate("/workspace", { replace: true });
  //   },
  //   [isAuthenticated, navigate],
  // );
  ///[END]  iaskour code

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email");
    const password = formData.get("password");

    if (typeof email !== "string" || typeof password !== "string") {
      setError("Please fill in all fields.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    startAuth();

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      loginSuccess(data.user, data.access_token);
    } catch (err) {
      authFailure();
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong");
      }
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
          Welcome back.
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
          Sign in to your shared space for ideas and progress.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-medium text-[#F2F3F7]">
          Email
        </label>
        <input
          type="email"
          name="email"
          id="email"
          placeholder="you@example.com"
          autoComplete="email"
          className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
        />
      </div>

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
            placeholder="Enter your password"
            autoComplete="current-password"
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

      <div className="mb-6 flex justify-end">
        <Link
          to="/forgot-password"
          className="text-sm font-medium text-[#B99DFF] transition hover:text-[#A88AFF] hover:underline"
        >
          Forgot password?
        </Link>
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
        disabled={isLoading}
        className="mt-2 flex w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:bg-[linear-gradient(135deg,#9168ff,#7048ff)] hover:shadow-purple-900/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? "Signing in..." : "Sign in"}
      </button>

      <p className="mt-8 text-center text-sm flex justify-around text-[#ABB7C9]">
        New to DocFlow?
        <Link
          to="/register"
          className="font-semibold text-[#B99DFF] transition hover:text-[#A88AFF] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
