import { ArrowRight, Check, FileText, Sparkles } from "lucide-react";

const actions = ["Summarize", "Correct Grammar", "Translate"];

export default function AuthProductPreview() {
  return (
    <figure
      aria-label="DocFlow editor preview showing AI Copilot translating hello into French"
      className="relative mx-auto max-w-[720px] py-8 xl:pr-6"
    >
      <div className="overflow-hidden rounded-2xl border border-violet-300/25 bg-[#14181E] text-[#F2F3F7] shadow-2xl xl:-rotate-2">
        <div className="flex items-center gap-3 border-b border-white/10 bg-[#1A1E28] px-6 py-4 text-sm text-[#ABB7C9]">
          <FileText size={16} className="shrink-0 text-violet-300" aria-hidden="true" />
          <span>The One Piece</span>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-white">Chapter one</span>
        </div>

        <div className="min-h-[340px] px-7 pb-24 pt-9 xl:px-10">
          <p className="text-4xl font-bold tracking-tight">Chapter one</p>

          <p className="mt-3 flex items-center gap-2 text-xs text-[#ABB7C9]">
            <Check size={13} className="text-emerald-300" aria-hidden="true" />
            Saved <span aria-hidden="true">·</span> Team Workspace
          </p>

          <div className="mt-7 border-t border-white/10 pt-6">
            <span className="rounded bg-violet-500/35 px-1.5 py-0.5 text-lg text-violet-100 ring-1 ring-violet-400/40">
              hello
            </span>

            <ul className="mt-4 flex w-fit flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#1B202A] p-1 text-xs">
              {actions.map((action) => (
                <li
                  key={action}
                  className={`rounded-lg px-2.5 py-2 ${
                    action === "Translate"
                      ? "bg-violet-500/20 font-semibold text-violet-200"
                      : "text-[#ABB7C9]"
                  }`}
                >
                  {action}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-16 ml-auto mr-4 w-64 rounded-2xl border border-violet-300/30 bg-gradient-to-br from-[#2D2049] to-[#1A1C29] p-5 text-white shadow-[0_16px_50px_-14px_rgba(118,73,255,.55)] xl:-mr-4">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles size={16} className="text-violet-300" aria-hidden="true" />
          AI Copilot
        </p>

        <p className="mt-4 text-xs text-violet-200">Translation to French</p>
        <p className="mt-2 flex items-center gap-3">
          <span className="text-sm text-[#C8BDD8]">hello</span>
          <ArrowRight size={15} className="text-violet-300" aria-hidden="true" />
          <span lang="fr" className="text-xl font-semibold">Bonjour</span>
        </p>
      </div>
    </figure>
  );
}