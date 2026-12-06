import { ReactNode } from "react";
import { Link } from "react-router-dom";

type LegalPageLayoutProps = {
  title: string;
  children: ReactNode;
};

export default function LegalPageLayout({
  title,
  children,
}: LegalPageLayoutProps) {
  return (
    <main className="min-h-screen bg-[#0D1117] px-5 py-10 text-[#F2F3F7] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-12 flex flex-wrap items-center justify-between gap-4 border-b border-[#26303D] pb-6">
          <Link
            to="/login"
            className="text-2xl font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A88AFF]"
          >
            DocFlow
          </Link>

          <nav
            aria-label="Legal pages"
            className="flex flex-wrap gap-5 text-sm"
          >
            <Link
              to="/privacy-policy"
              className="text-[#B99DFF] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A88AFF]"
            >
              Privacy Policy
            </Link>

            <Link
              to="/terms-of-service"
              className="text-[#B99DFF] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A88AFF]"
            >
              Terms of Service
            </Link>

            <Link
              to="/login"
              className="text-[#ABB7C9] hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A88AFF]"
            >
              Sign in
            </Link>
          </nav>
        </header>

        <article>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {title}
          </h1>

          <p className="mt-3 text-sm text-[#8B95A7]">
            Last updated: December 6, 2026
          </p>

          <div className="mt-10 space-y-9 text-sm leading-7 text-[#ABB7C9]">
            {children}
          </div>
        </article>

        <footer className="mt-16 border-t border-[#26303D] pt-6 text-center text-xs text-[#778397]">
          © {new Date().getFullYear()} DocFlow. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
