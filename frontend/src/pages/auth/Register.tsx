import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { API_BASE_URL } from "../../features/workspace/config/api";

export default function Register() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(
    function () {
      if (isAuthenticated) navigate("/dashbord", { replace: true });
    },
    [isAuthenticated, navigate],
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name");
    const email = formData.get("email");
    const password = formData.get("password");
    const passwordConf = formData.get("passwordConf");

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof passwordConf !== "string"
    ) {
      setError("Please fill in all fields.");
      return;
    }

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
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Registration failed");
      }

      setSuccess("Account created successfully!");
    } catch (err) {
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
          <h1 className="text-slate-900 text-3xl font-bold">
            Create your account
          </h1>
          <p className="text-slate-500 mt-4 text-sm">
            Start using DocFlow today
          </p>
        </div>
        <div>
          <label
            htmlFor="name"
            className="text-slate-700 mb-3 font-medium block"
          >
            Name
          </label>
          <input
            type="text"
            name="name"
            id="name"
            placeholder="Your name"
            required
            className="w-full rounded-lg border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 text-slate-700"
          />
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
            placeholder="Create a password"
            minLength={8}
            required
            className="w-full rounded-lg border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 text-slate-700"
          />
        </div>
        <div>
          <label
            htmlFor="passwordConf"
            className="text-slate-700 mb-3 font-medium block"
          >
            Confirm Password
          </label>
          <input
            type="password"
            name="passwordConf"
            id="passwordConf"
            placeholder="Confirm your password"
            minLength={8}
            required
            className="w-full rounded-lg border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 text-slate-700"
          />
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
          className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700"
        >
          Create Account
        </button>
        <p className=" text-center text-slate-600">
          Already have an account.
          <Link
            to="/login"
            className="font-medium mx-5 text-indigo-600 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}
