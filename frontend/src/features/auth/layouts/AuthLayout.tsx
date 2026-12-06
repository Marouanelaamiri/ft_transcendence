import { Outlet, Link } from "react-router-dom";

export default function AuthLayout() {
  return (
    <main className="grid min-h-screen w-full grid-cols-1 bg-[#151925] md:grid-cols-[45%_55%]">
      {/* Left branding panel */}
      <section className="hidden min-h-screen flex-col justify-between bg-[#151925] p-8 sm:p-12 lg:p-14 md:flex">
        <Link to="/" className="flex items-center gap-3 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#7048FF] font-bold">
            DF
          </span>
          <span className="text-4xl font-bold">DocFlow</span>
        </Link>

        {/* Document preview */}
        <div className="relative my-12 w-full rounded-xl border border-[#303846] bg-[#191D25] shadow-2xl shadow-black/20">
          <div className="flex items-center gap-3 border-b border-[#303846] px-5 py-4 text-xs text-[#ABB7C9]">
            <span>My Workspace</span>
            <span className="text-[#626B7C]">/</span>
            <span className="font-semibold text-white">Chapter one</span>
          </div>

          <div className="p-7 pb-24 sm:p-9 sm:pb-24">
            <h2 className="text-3xl font-bold text-[#F2F3F7]">Chapter one</h2>

            <div className="mt-3 flex items-center gap-2 text-xs text-[#ABB7C9]">
              <span className="text-emerald-400">✓</span>
              <span>Saved</span>
              <span>·</span>
              <span>Team Workspace</span>
            </div>

            <div className="my-7 h-px bg-[#303846]" />

            <span className="rounded bg-[#493477] px-3 py-1.5 text-sm text-white">
              hello
            </span>

            <div className="mt-6 flex flex-wrap gap-2 text-xs text-[#ABB7C9]">
              <span className="rounded-md border border-[#343D4B] bg-[#222A35] px-3 py-2">
                Summarize
              </span>
              <span className="rounded-md border border-[#343D4B] bg-[#222A35] px-3 py-2">
                Correct Grammar
              </span>
              <span className="rounded-md border border-[#514078] bg-[#33264E] px-3 py-2 text-[#C7ADFF]">
                Translate
              </span>
            </div>

            <div className="mt-10 space-y-3">
              <div className="h-2 w-full rounded bg-[#303846]" />
              <div className="h-2 w-5/6 rounded bg-[#303846]" />
              <div className="h-2 w-4/6 rounded bg-[#303846]" />
            </div>
          </div>

          {/* AI suggestion */}
          <div className="absolute bottom-4 right-4 w-52 rounded-xl border border-[#49366F] bg-[#201C30] p-3 shadow-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <span className="text-[#B99AFF]">✦</span>
              DocFlow AI
            </div>
            <p className="mt-3 text-[10px] text-[#9295A8]">
              French translation
            </p>
            <div className="mt-1 flex items-center gap-2 text-sm">
              <span className="text-[#ABB7C9]">Hello</span>
              <span className="text-[#9875FF]">→</span>
              <span className="font-semibold text-white">Bonjour</span>
            </div>
          </div>
        </div>

        <p className="text-sm tracking-wide text-[#ABB7C9]/60">
          A little less scattered. A lot more connected.
        </p>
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
