import { FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../../context/AuthContext";
import { loginUser } from "../services/authService";

export default function TwoFactorLogin() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const location = useLocation();
  const navigate = useNavigate();

  const { authFailure, isLoading, loginSuccess, startAuth } = useAuth();

  const { email, password } = location.state || {};

  if (!email || !password) {
    return <Navigate to="/login" replace />;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");

    if (!/^\d{6}$/.test(code)) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    startAuth();

    try {
      const data = await loginUser(email, password, code);

      loginSuccess(data.user, data.access_token);
      navigate("/workspace", { replace: true });
    } catch (err) {
      authFailure();

      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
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
          Two-factor authentication.
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
          Enter the 6-digit verification code from your authenticator app to
          continue signing in.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-2">
        <label htmlFor="code" className="text-sm font-medium text-[#F2F3F7]">
          Authentication code
        </label>

        <input
          type="text"
          name="code"
          id="code"
          value={code}
          onChange={(e) =>
            setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          placeholder="000000"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 text-center text-lg tracking-[0.5em] text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading || code.length !== 6}
        className="mt-2 flex w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:bg-[linear-gradient(135deg,#9168ff,#7048ff)] hover:shadow-purple-900/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? "Verifying..." : "Verify and sign in"}
      </button>

      <p className="mt-8 text-center text-sm text-[#ABB7C9]">
        Having trouble?{" "}
        <Link
          to="/login"
          replace
          className="font-semibold text-[#B99DFF] transition hover:text-[#A88AFF] hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
