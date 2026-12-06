import { Outlet, Link } from "react-router-dom";
import leftPane from "../../../assets/leftPanel.png";

export default function AuthLayout() {
  return (
    <main className="grid min-h-screen w-full grid-cols-1 bg-[#151925] md:grid-cols-[60%_40%]">
      {/* Left branding panel */}
      <section className="relative hidden h-screen overflow-hidden bg-[#151925] md:block">
        <img
          src={leftPane}
          alt="DocFlow workspace"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </section>

      {/* Right full-screen authentication area */}
      <section className="flex min-h-screen w-full flex-col items-center justify-center bg-[#0E141B] px-6 py-10 md:px-12">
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
    </main>
  );
}
