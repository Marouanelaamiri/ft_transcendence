import { FormEvent, useEffect, useState } from "react";

// [START]  iaskour imports : i added useSearchParams to get the token from the url
import { Link, useNavigate, useSearchParams } from "react-router-dom";
/// [END]  iaskour imports

import { useAuth } from "../../context/AuthContext";
import { API_BASE_URL } from "../../features/workspace/config/api";

export default function Login() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
    <main className="flex items-center justify-center min-h-screen bg-slate-400 px-4">
      <form
        onSubmit={handleSubmit}
        className="max-w-md space-y-5 rounded-md bg-white p-8 shadow-lg"
      >
        <div className="text-center">
          <h1 className="text-slate-900 text-3xl font-bold">Welcome back</h1>
          <p className="text-slate-500 mt-4 text-sm">
            sign in your DocFlow account
          </p>
        </div>
        <div>
          <label
            htmlFor="email"
            className="text-slate-700 mb-3 font-medium block"
          >
            Email
          </label>
          <input
            type="email"
            name="email"
            id="email"
            placeholder="you@example.com"
            required
            className="w-full rounded-lg border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 text-slate-700"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="text-slate-700 mb-3 font-medium block"
          >
            Password
          </label>
          <input
            type="password"
            name="password"
            id="password"
            placeholder="password"
            minLength={8}
            required
            className="w-full rounded-lg border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 text-slate-700"
          />
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-1 text-slate-600">
            <input
              type="checkbox"
              name="rememberMe"
              className="accent-indigo-600"
            />
            Keep me signed in
          </label>
          <Link
            to="/forgot-password"
            className="font-medium text-indigo-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="text-sm text-green-600">
            {success}
          </p>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Signing in..." : "Sign in"}
        </button>
        <p className="text-slate-600">
          Don't have an account?
          <Link
            to="/register"
            className="font-medium mx-2 text-indigo-600 hover:underline"
          >
            Create one
          </Link>
        </p>
      </form>
    </main>
  );
}
