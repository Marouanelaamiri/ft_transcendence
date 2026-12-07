import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../services/authService";
import Button from "../../../components/ui/Button";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!token) {
      setError("Invalid or missing verification link.");
      return;
    }

    setIsLoading(true);

    try {
      const data = await verifyEmail(token);
      setSuccess(data.message);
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
          Verify your email.
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
          Confirm your email address to activate your DocFlow account.
        </p>
      </div>

      {!token && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          Invalid or missing verification link.
        </p>
      )}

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
        disabled={isLoading || !token || !!success}
        className="mt-2 w-full transition duration-200"
      >
        {isLoading ? "Verifying email..." : "Verify email"}
      </Button>

      <p className="mt-8 text-center text-sm flex justify-around text-[#ABB7C9]">
        Already verified?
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
