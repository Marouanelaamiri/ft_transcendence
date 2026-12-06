import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../services/authService";
import Button from "../../../components/ui/Button";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setIsLoading(true);

    try {
      const data = await forgotPassword(email.trim());
      setSuccess(data.message);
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
          Let's get you back in.
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
          Enter the email address associated with your account and we'll help
          you reset your password.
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          className="w-full rounded-xl border border-[#26303D] bg-[#192029] px-4 py-3 text-sm text-[#F2F3F7] outline-none placeholder:text-[#778397] transition focus:border-[#A88AFF] focus:ring-2 focus:ring-[#A88AFF]/20"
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

      {success && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400"
        >
          {success}
        </p>
      )}

      <Button
        type="submit"
        variant="docflow"
        disabled={isLoading}
        className="mt-2 w-full transition duration-200"
      >
        {isLoading ? "Sending..." : "Send reset link"}
      </Button>

      <p className="mt-8 text-center text-sm flex justify-around text-[#ABB7C9]">
        Remember your password?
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
