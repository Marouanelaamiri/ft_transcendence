import {
  ArrowRight,
  Check,
  ChevronRight,
  FileText,
  FolderOpen,
  History,
  MessagesSquare,
  MousePointer2,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const features = [
  {
    icon: FolderOpen,
    title: "Give every project a home",
    description:
      "Organize your writing into shared workspaces. Invite your team, keep related documents together, and find your way back with recent documents and clear navigation.",
    detail: "Workspaces & invitations",
  },
  {
    icon: UsersRound,
    title: "Write alongside your team",
    description:
      "Open the same document and see your teammates' edits, cursors, and presence. Save indicators let you follow changes from the editor to a saved document.",
    detail: "Live editing & presence",
  },
  {
    icon: Sparkles,
    title: "Find the words with AI",
    description:
      "Start a draft in the assistant panel, or select a passage to summarize, rewrite, correct, or translate. Responses stream into view, with a chance to review inline changes.",
    detail: "Your writing copilot",
  },
  {
    icon: MessagesSquare,
    title: "Keep the conversation going",
    description:
      "Add friends and talk through ideas in private chat. Search conversations, follow unread messages, and see when friends are online without leaving DocFlow.",
    detail: "Friends, chat & notifications",
  },
  {
    icon: ShieldCheck,
    title: "Choose who can do what",
    description:
      "Give each workspace member an admin, editor, or viewer role. Invite collaborators, adjust their access, and keep viewing and editing permissions appropriate to the project.",
    detail: "Roles & membership",
  },
  {
    icon: History,
    title: "Take your work further",
    description:
      "Rename documents, return to recent work, and export your writing. Autosave records document revisions, while profile settings bring your avatar and optional two-factor authentication together.",
    detail: "Document tools & profiles",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your workspace",
    description:
      "Give your project a name, invite collaborators, and choose the roles that fit your team.",
  },
  {
    number: "02",
    title: "Bring your ideas together",
    description:
      "Open a document, write with your team, and use chat to talk through the next revision.",
  },
  {
    number: "03",
    title: "Polish and share",
    description:
      "Use AI when you need a fresh perspective, review your changes, and export the finished work.",
  },
];

function ProductPreview() {
  return (
    <figure
      className="mx-auto mt-12 max-w-5xl overflow-hidden rounded-2xl border border-[#574570] bg-[#161520] shadow-[0_25px_65px_#09081388,0_0_36px_#8757ff24] sm:mt-16"
      aria-label="Illustrative DocFlow workspace preview"
    >
      <figcaption className="flex min-h-12 items-center justify-between gap-3 border-b border-[#30283f] bg-[#1c1929] px-4 py-3 text-xs text-[#cbbfde] sm:px-5 sm:text-sm">
        <div className="flex min-w-0 items-center gap-2">
          <FolderOpen size={16} className="shrink-0" aria-hidden="true" />
          <span className="truncate">Product Studio</span>
          <ChevronRight size={13} className="shrink-0" aria-hidden="true" />
          <strong className="truncate font-semibold text-[#f2f3f7]">
            Launch plan
          </strong>
        </div>
        <span className="hidden shrink-0 text-xs text-[#b4a5ca] sm:block">
          Illustrative preview
        </span>
      </figcaption>

      <div className="grid sm:grid-cols-[minmax(0,1fr)_210px] lg:grid-cols-[150px_minmax(0,1fr)_240px]">
        <div
          className="hidden border-r border-[#30283f] bg-[#181622] px-3 py-6 lg:block"
          aria-hidden="true"
        >
          <p className="mb-3 px-2 text-xs font-medium uppercase tracking-wider text-[#bcafcf]">
            Documents
          </p>
          <div className="flex items-center gap-2 rounded-md bg-[#302349] px-2 py-2 text-sm text-[#e1d3ff]">
            <FileText size={15} /> Launch plan
          </div>
          <div className="mt-1 flex items-center gap-2 px-2 py-2 text-sm text-[#c0b6d1]">
            <FileText size={15} /> Research
          </div>
          <div className="flex items-center gap-2 px-2 py-2 text-sm text-[#c0b6d1]">
            <FileText size={15} /> Feedback
          </div>
        </div>

        <div className="min-w-0 p-6 text-left sm:p-8">
          <div className="flex items-center justify-between gap-2 text-xs text-[#bcafcf]">
            <span>Team document</span>
            <span className="inline-flex items-center gap-1 text-[#a7ead3]">
              <Check size={14} aria-hidden="true" /> Saved
            </span>
          </div>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-[#f2f3f7]">
            Launch plan
          </h2>
          <p className="mt-4 text-sm leading-7 text-[#cfcae0]">
            Let's review the onboarding draft before we share it with our first
            testers.
          </p>
          <p className="mt-3 text-sm leading-7">
            <span className="rounded border-r-2 border-[#a7ead3] bg-[#224038] px-1 py-0.5 text-[#e1f8ee]">
              Collect feedback by Thursday.
            </span>
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#a7ead3]">
            <MousePointer2 size={14} aria-hidden="true" /> Maya is editing
          </span>
        </div>

        <div className="border-t border-[#30283f] bg-[#191625] p-5 text-left sm:border-l sm:border-t-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#e3d5ff]">
            <Sparkles size={17} aria-hidden="true" /> AI Copilot
          </h3>
          <p className="mt-2 text-xs leading-5 text-[#b4a5ca]">
            A fresh perspective on your draft.
          </p>
          <div className="mt-4 rounded-lg border border-[#57416f] bg-[#251d36] p-4">
            <p className="text-xs font-semibold text-[#e1ceff]">Summary</p>
            <p className="mt-2 text-sm leading-6 text-[#cfcae0]">
              Review onboarding with the first testers and gather feedback by
              Thursday.
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const destination = isAuthenticated ? "/workspace" : "/register";
  const actionLabel = isAuthenticated ? "Open workspace" : "Get started";

  return (
    <div className="relative isolate min-h-screen bg-[#0D1117] text-[#F2F3F7] [&_a]:no-underline [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-[#B99DFF]">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-[#b99dff] px-4 py-3 text-[#151925] focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <header className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-4 border-b border-[#a88aff24] px-5 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 rounded-lg text-lg font-bold tracking-tight text-[#f2f3f7]"
          aria-label="DocFlow home"
        >
          <span
            className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#8b60ff] to-[#5935ff] text-sm text-white"
            aria-hidden="true"
          >
            DF
          </span>
          DocFlow
        </Link>
        <nav
          aria-label="Landing navigation"
          className="flex items-center gap-5 text-sm sm:gap-8"
        >
          <a
            href="#features"
            className="hidden text-[#abb7c9] transition-colors hover:text-white sm:inline"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="hidden text-[#abb7c9] transition-colors hover:text-white sm:inline"
          >
            How it works
          </a>
          <Link
            to={isAuthenticated ? "/workspace" : "/login"}
            className="inline-flex min-h-11 items-center rounded-lg border border-[#b99dff46] px-4 font-medium text-[#e4ddf5] transition-colors hover:bg-[#a88aff19] hover:text-white"
          >
            {isAuthenticated ? "My workspaces" : "Sign in"}
          </Link>
        </nav>
      </header>

      <main id="main-content">
        <section
          aria-labelledby="hero-title"
          className="mx-auto mt-6 max-w-6xl rounded-3xl
					border border-[#26303D]
					bg-[radial-gradient(ellipse_at_30%_25%,#31205c,#131824_65%)]
					px-5 pb-20 pt-14 sm:px-8 sm:pb-24 sm:pt-20"
        >
          <div className="mx-auto max-w-4xl text-center">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#b99dff30] bg-[#b99dff0a] px-4 py-2 text-xs font-medium text-[#d4c3f6]">
              <Sparkles size={14} aria-hidden="true" /> A shared space for your
              next great idea
            </p>
            <h1
              id="hero-title"
              className="text-4xl font-bold leading-[1.08] tracking-[-0.05em] sm:text-6xl lg:text-7xl"
            >
              Write together.
              <br />
              <span className="text-[#b99dff]">Bring ideas to life.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-[#abb7c9] sm:text-lg">
              From the first rough note to the next shared draft, DocFlow brings
              your documents, teammates, and conversations into one place.
              Organize projects in workspaces, write together in real time, and
              turn to AI Copilot when you need help finding the words.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={destination}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#8050ff] to-[#5932ff] px-6 text-sm font-semibold text-white shadow-[0_8px_24px_#5832ff47] transition-colors hover:from-[#9168ff] hover:to-[#7048ff]"
              >
                {actionLabel}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a
                href="#features"
                className="inline-flex min-h-12 items-center gap-2 rounded-lg px-4 text-sm font-medium text-[#d9cee9] hover:text-white"
              >
                Explore the features
                <ChevronRight size={16} aria-hidden="true" />
              </a>
            </div>
            <p className="mt-5 text-xs leading-6 text-[#b4a5ca]">
              Shared workspaces · Live collaboration · AI-assisted writing
            </p>
          </div>
          <ProductPreview />
        </section>

        <section
          id="features"
          aria-labelledby="features-title"
          className="scroll-mt-8 border-y border-[#a88aff1c] bg-[#10151c]/50 px-5 py-20 sm:px-8 sm:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b99dff]">
                More room for your ideas
              </p>
              <h2
                id="features-title"
                className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
              >
                Your writing, your team,
                <br />
                all in the same place.
              </h2>
              <p className="mt-5 text-base leading-7 text-[#abb7c9]">
                Plan a project, work through a chapter, or collect your team's
                research. DocFlow connects the writing itself with the people
                and tools around it.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, description, detail }) => (
                <article
                  key={title}
                  className="rounded-2xl border border-[#30303f] bg-[#191c29] p-6 sm:p-7"
                >
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#b99dff26] bg-[#382765]/50 text-[#c4aeff]">
                    <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
                  </div>
                  <p className="text-xs font-medium text-[#b4a5ca]">{detail}</p>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-[#abb7c9]">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="steps-title"
          className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b99dff]">
              From idea to shared draft
            </p>
            <h2
              id="steps-title"
              className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Start with a space. Make it yours.
            </h2>
          </div>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(({ number, title, description }) => (
              <li key={number} className="border-t border-[#574570] pt-6">
                <span
                  className="text-sm font-semibold tracking-widest text-[#b99dff]"
                  aria-hidden="true"
                >
                  {number}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#abb7c9]">
                  {description}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#574570] bg-[#251d36] p-7 sm:flex-row sm:items-center sm:p-10">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Give your next draft a home.
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#cbbfde]">
                Bring your ideas. Invite your people. Start writing.
              </p>
            </div>
            <Link
              to={destination}
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#b99dff] px-6 text-sm font-semibold text-[#211337] transition-colors hover:bg-[#cbb5ff]"
            >
              {actionLabel}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t border-[#A88AFF24]">
  <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-8 sm:px-8 md:flex-row">

    {/* Brand */}
    <div className="flex flex-col items-center gap-1 md:items-start">
      <span className="text-lg font-bold tracking-tight text-[#D9CEE9]">
        Doc<span className="text-[#A88AFF]">Flow</span>
      </span>

      <p className="text-xs text-[#8B95A7]">
        A shared space for ideas, words, and the people behind them.
      </p>
    </div>

    {/* Legal links */}
    <div className="flex items-center gap-4 text-xs text-[#ABB7C9]">
      <Link
        to="/privacy-policy"
        className="transition-colors hover:text-[#B99DFF]"
      >
        Privacy Policy
      </Link>

      <span className="h-3 w-px bg-[#A88AFF30]" />

      <Link
        to="/terms-of-service"
        className="transition-colors hover:text-[#B99DFF]"
      >
        Terms of Service
      </Link>
    </div>

    {/* Copyright */}
    <p className="text-xs text-[#8B95A7]">
      © {new Date().getFullYear()} DocFlow.
    </p>

  </div>
</footer>
    </div>
  );
}
