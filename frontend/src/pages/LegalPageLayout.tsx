import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

type LegalPageLayoutProps = {
  title: string;
  children: ReactNode;
};

export function LegalSection({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-[#F2F3F7]">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#30265C] text-xs font-medium text-[#C6B2FF]">
          {String(number).padStart(2, "0")}
        </span>
        {title}
      </h2>
      <div className="space-y-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_li::marker]:text-[#A88AFF] [&_h3]:font-semibold [&_h3]:text-[#C8D1E1]">
        {children}
      </div>
    </section>
  );
}

export default function LegalPageLayout({
  title,
  children,
}: LegalPageLayoutProps) {
  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[#0D1117] text-[#ABB7C9]">
      <header className="shrink-0 border-b border-[#26303D]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            to="/"
            className="flex items-center gap-3 text-xl font-bold text-[#F2F3F7]"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[linear-gradient(135deg,#8b60ff,#5935ff)] text-sm text-white">
              DF
            </span>
            DocFlow
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 text-sm transition-colors hover:text-[#F2F3F7]"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>
        </div>
      </header>
      <div className="shrink-0 px-5 py-6 text-center sm:py-8">
        <h1 className="text-2xl font-bold tracking-tight text-[#F2F3F7] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[#8B95A7]">
          Transparency, security and trust at DocFlow.
        </p>
      </div>
      <article
        aria-label={title}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8050FF] [scrollbar-width:thin] [scrollbar-color:#354151_transparent]"
      >
        <div className="mx-auto max-w-3xl space-y-8 px-5 pb-10 pt-2 text-sm leading-7 sm:px-8">
          {children}
        </div>
      </article>
      <footer className="shrink-0 border-t border-[#26303D] px-4 py-3 text-center text-xs text-[#778397]">
        © {new Date().getFullYear()} DocFlow
      </footer>
    </main>
  );
}
