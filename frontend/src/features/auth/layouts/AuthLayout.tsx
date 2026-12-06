import { Outlet, Link } from "react-router-dom";

export default function AuthLayout() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0D1117] p-4 sm:p-6">
      <div className="grid min-h-[600px] w-full max-w-6xl grid-cols-1 gap-2 overflow-hidden rounded-3xl border border-[#26303D] bg-[#11171E] md:grid-cols-[45%_55%]">
        {/* Left branding panel */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_30%_25%,#31205c,#131824_65%)] p-8 md:p-12">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#8b60ff,#5935ff)] text-lg font-bold text-white shadow-lg shadow-purple-900/30">
              DF
            </div>

            <span className="text-2xl font-bold tracking-tight text-white">
              DocFlow
            </span>
          </div>

          <div className="max-w-md">
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#F2F3F7]">
              A shared space.
              <br />A clear next step.
            </h1>

            <p className="mt-6 max-w-sm text-base leading-7 text-[#ABB7C9]">
              Bring your documents, your ideas and your people together. Make
              progress, together.
            </p>
          </div>

          <div className="text-sm font-medium tracking-wide text-[#ABB7C9]/70">
            A little less scattered. A lot more connected.
          </div>
        </section>
        <section className="flex flex-col items-center justify-center rounded-3xl bg-[#0E141B] p-8 md:p-12">
          <div className="flex w-full flex-1 items-center justify-center">
            <Outlet />
          </div>

          <footer className="mt-8 flex flex-wrap justify-center gap-5 text-xs text-[#778397]">
            <Link
              to="/privacy-policy"
              className="hover:text-[#B99DFF] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A88AFF]"
            >
              Privacy Policy
            </Link>

            <Link
              to="/terms-of-service"
              className="hover:text-[#B99DFF] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A88AFF]"
            >
              Terms of Service
            </Link>
          </footer>
        </section>
      </div>
    </main>
  );
}
