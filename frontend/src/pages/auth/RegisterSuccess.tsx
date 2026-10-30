import { Link } from "react-router-dom";

export default function RegisterSuccess() {
  return (
    <div className="flex w-full max-w-md flex-col justify-center">
      {/* Success message */}
      <h2 className="text-3xl font-bold tracking-tight text-[#F2F3F7]">
        Your account is ready
      </h2>

      <p className="mt-3 text-sm leading-6 text-[#ABB7C9]">
        You’re ready to create your first workspace and invite your team.
      </p>

      {/* Go to workspaces */}
      <Link
        to="/login"
        className="mt-12 flex w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition duration-200 hover:bg-[linear-gradient(135deg,#9168ff,#7048ff)] hover:shadow-purple-900/30"
      >
        Go to Login
      </Link>
    </div>
  );
}
