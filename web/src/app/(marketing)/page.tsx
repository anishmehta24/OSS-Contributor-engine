import Link from "next/link";
import {
  ArrowRight,
  Brain,
  Check,
  FileDiff,
  LayoutDashboard,
  ListOrdered,
  MessageSquareText,
  Search,
  Sparkles,
  TerminalSquare,
  Wand2,
} from "lucide-react";
import { fapi } from "@/lib/api/server";
import { GitHubIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { ClaudeCodeSection } from "@/components/marketing/claude-code-section";

const GITHUB_URL = "https://github.com/anishmehta24/OSS-Contributor-engine";

const FEATURES = [
  {
    icon: Brain,
    title: "Profile from real work",
    body: "Reads your top GitHub repos to work out what you actually build: languages, frameworks, domains and experience.",
  },
  {
    icon: Search,
    title: "Hunt where it counts",
    body: "Searches active, well-starred projects that ask for help, then picks their open, unassigned beginner issues.",
  },
  {
    icon: Sparkles,
    title: "Investigate end to end",
    body: "Four specialist agents read the issue, map the repo, scan its history and propose an approach in about fifteen seconds.",
  },
  {
    icon: Wand2,
    title: "Draft, then ship",
    body: "A tone-guarded writer drafts the comment. The Pilot can write the patch, run the tests and open the PR after you review it.",
  },
];

const MOCK_MATCHES = [
  {
    repo: "pandas-dev/pandas",
    label: "good first issue",
    title: "Improve error message for invalid frequency strings",
    score: 0.92,
    bars: [0.94, 0.88, 0.7, 0.9, 0.95],
    why: "Matches your Python data work; a small, well-scoped error-handling fix.",
  },
  {
    repo: "scikit-learn/scikit-learn",
    label: "good first issue",
    title: "Fix broken links in the documentation",
    score: 0.87,
    bars: [0.8, 0.93, 0.98, 0.9, 0.9],
  },
  {
    repo: "langgenius/dify",
    label: "help wanted",
    title: "Accept a session parameter instead of opening one per call",
    score: 0.84,
    bars: [0.78, 0.95, 0.85, 0.7, 1],
  },
];

const SCORE_LABELS = ["skill", "health", "fresh", "difficulty", "impact"];

export default async function LandingPage() {
  // Live numbers, best-effort: a broken backend must not break the page.
  const [stats, cost] = await Promise.all([
    fapi.dbStats().catch(() => null),
    fapi.globalCost().catch(() => null),
  ]);
  const hasStats = (stats?.users ?? 0) > 0 || (cost?.total_calls ?? 0) > 0;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 -top-24" />
        <div aria-hidden className="bg-glow pointer-events-none absolute inset-x-0 -top-40 h-[720px]" />

        <div className="relative mx-auto max-w-6xl px-6 pt-16 pb-20 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <Link
              href="#claude-code"
              className="group inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-background/60 py-1 pr-3 pl-1 text-sm backdrop-blur transition-colors hover:border-primary/40"
            >
              <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                New
              </span>
              <span className="truncate text-muted-foreground transition-colors group-hover:text-foreground">
                Connect Claude Code: your daily open-source loop, on autopilot
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>

            <h1 className="mt-8 text-balance text-5xl leading-[1.02] font-semibold sm:text-7xl">
              <span className="text-fade">Open-source issues</span>
              <br />
              that <span className="text-brand">fit your skills.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-balance text-lg leading-relaxed text-muted-foreground">
              Five agents profile your GitHub history, find issues in active
              projects that want help, investigate one end to end, and draft a
              comment you&apos;d be comfortable posting. Then your own Claude
              Code keeps the work going while you&apos;re away.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/signin"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background shadow-sm transition-opacity hover:opacity-85 sm:w-auto"
              >
                <GitHubIcon className="h-4 w-4" />
                Sign in with GitHub
              </Link>
              <Link
                href="/claude-code"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-background/60 px-6 text-sm font-medium backdrop-blur transition-colors hover:border-primary/50 hover:bg-primary/10 sm:w-auto"
              >
                <TerminalSquare className="h-4 w-4 text-primary" />
                Connect Claude Code
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                Star on GitHub
              </a>
              <Link
                href="#how-it-works"
                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
              >
                See how it works <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <ProductShot />
        </div>
      </section>

      {/* Live stats */}
      {hasStats && (
        <section className="border-y border-border">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 sm:grid-cols-4">
            <Stat value={(stats?.users ?? 0).toLocaleString()} label="developers profiled" />
            <Stat value={(stats?.issues ?? 0).toLocaleString()} label="issues tracked" />
            <Stat value={(stats?.investigations ?? 0).toLocaleString()} label="investigations run" />
            <Stat value={`$${(cost?.total_cost_usd ?? 0).toFixed(2)}`} label="spent on LLMs" />
          </dl>
        </section>
      )}

      {/* Features: Linear-style columns with hairline dividers */}
      <section id="features" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <h2 className="max-w-3xl text-3xl leading-[1.1] font-semibold sm:text-5xl">
            Built like a small engineering team.{" "}
            <span className="text-muted-foreground">
              Five agents, each with one job, take an issue from search to a
              drafted pull request.
            </span>
          </h2>
          <div className="mt-16 grid grid-cols-1 border-t border-border sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <div
                key={title}
                className={`border-border py-8 sm:px-6 ${i > 0 ? "lg:border-l" : "lg:pl-0"} ${i % 2 === 1 ? "sm:border-l lg:border-l" : ""} ${i >= 2 ? "sm:border-t lg:border-t-0" : ""}`}
              >
                <Icon className="h-5 w-5 text-primary" />
                <h3 className="mt-5 font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works: bento grid */}
      <section id="how-it-works" className="scroll-mt-24 border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-4 max-w-3xl text-3xl leading-[1.1] font-semibold sm:text-5xl">
            From your GitHub to a pull request.{" "}
            <span className="text-muted-foreground">
              Every step is visible, scored and yours to change.
            </span>
          </h2>

          <div className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-6">
            <BentoCard
              className="lg:col-span-4"
              icon={ListOrdered}
              title="Ranked, explainable matches"
              body="Each issue is scored on skill fit, repo health, freshness, difficulty and impact, with a one-line reason it fits you. At most two per repo, never your own."
            >
              <div className="space-y-2.5">
                {MOCK_MATCHES.slice(0, 2).map((m) => (
                  <div key={m.repo} className="rounded-xl border border-border bg-background/60 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {m.repo} · {m.label}
                      </p>
                      <span className="shrink-0 font-mono text-xs text-primary">
                        {m.score.toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-medium">{m.title}</p>
                    <ScoreBars values={m.bars} />
                  </div>
                ))}
              </div>
            </BentoCard>

            <BentoCard
              className="lg:col-span-2"
              icon={Brain}
              title="Profile from real work"
              body="Your languages, frameworks and domains, read from the code you've shipped."
            >
              <div className="flex flex-wrap gap-1.5">
                {["Python", "TypeScript", "React", "FastAPI", "Next.js", "pydantic", "backend", "AI agents"].map(
                  (chip, i) => (
                    <span
                      key={chip}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[0.7rem] ${
                        i < 2
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {chip}
                    </span>
                  ),
                )}
              </div>
              <div className="mt-4 rounded-xl border border-border bg-background/60 p-3">
                <p className="eyebrow">Experience</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-2/3 rounded-full bg-primary" />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Mid-level · full-stack</p>
              </div>
            </BentoCard>

            <BentoCard
              className="lg:col-span-2"
              icon={MessageSquareText}
              title="A comment you'd post"
              body="A tone-guarded writer drafts it. You copy, edit and post it yourself."
            >
              <div className="rounded-xl border border-border bg-background/60 p-4 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Hi! The parser drops the offset before raising, so the message
                  shows <code className="font-mono text-foreground">&quot;&quot;</code>.
                  I can pass the original string through and add a test. OK to
                  open a PR?
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs">
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Tone check passed</span>
                </div>
              </div>
            </BentoCard>

            <BentoCard
              className="lg:col-span-4"
              icon={Sparkles}
              title="A team of agents, working the issue"
              body="Send any match to the investigator. Four specialists read the issue, map the repo, scan its history and write an approach you can follow."
            >
              <div className="rounded-xl border border-white/10 bg-[var(--panel)] p-4 font-mono text-[0.78rem] text-white/60">
                <div className="mb-3 flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                  </span>
                  <span className="text-white/90">Investigating pandas-dev/pandas#61204</span>
                  <span className="ml-auto text-white/40">~15s</span>
                </div>
                <div className="space-y-2">
                  {[
                    ["Code Explorer", "mapped 18 files · entry point found", true],
                    ["History Scanner", "3 related commits · 1 prior PR", true],
                    ["Approach Synth", "drafted a 4-step plan", true],
                    ["Pitch Writer", "composing comment…", false],
                  ].map(([agent, note, done]) => (
                    <div key={agent as string} className="flex items-center gap-3">
                      <span
                        className={`grid h-4 w-4 shrink-0 place-items-center rounded-full ${
                          done ? "bg-primary/25 text-primary" : "bg-white/10 text-white/50"
                        }`}
                      >
                        {done ? (
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        ) : (
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                        )}
                      </span>
                      <span className="text-white/90">{agent as string}</span>
                      <span className="ml-auto truncate text-white/40">{note as string}</span>
                    </div>
                  ))}
                </div>
              </div>
            </BentoCard>

            <BentoCard
              className="lg:col-span-6"
              icon={FileDiff}
              title="The Pilot opens the PR"
              body="Run it locally and the Pilot writes the patch in a Docker sandbox, runs the project's tests, and opens the pull request from your account once you approve the diff."
              horizontal
            >
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[var(--panel)] font-mono text-[0.75rem]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-white/50">
                  <span>pandas/_libs/tslibs/offsets.pyx</span>
                  <span className="text-emerald-400">+3 −1</span>
                </div>
                <div className="space-y-0.5 p-3 leading-relaxed">
                  <p className="text-white/40">  if not match:</p>
                  <p className="bg-red-500/10 text-red-300">−     raise ValueError(INVALID_FREQ_ERR_MSG)</p>
                  <p className="bg-emerald-500/10 text-emerald-300">+     raise ValueError(</p>
                  <p className="bg-emerald-500/10 text-emerald-300">+         INVALID_FREQ_ERR_MSG.format(freq))</p>
                </div>
                <div className="flex items-center gap-2 border-t border-white/10 px-4 py-2 text-white/60">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  412 tests passed
                  <span className="ml-auto rounded-full bg-primary/20 px-2 py-0.5 text-primary">
                    PR opened
                  </span>
                </div>
              </div>
            </BentoCard>
          </div>
        </div>
      </section>

      {/* Connect Claude Code */}
      <ClaudeCodeSection />

      {/* Closing CTA */}
      <section className="relative overflow-hidden border-t border-border">
        <div aria-hidden className="bg-glow pointer-events-none absolute inset-x-0 top-0 h-[520px]" />
        <div className="relative mx-auto max-w-6xl px-6 py-28 text-center sm:py-36">
          <LogoMark className="mx-auto size-12" />
          <h2 className="mx-auto mt-8 max-w-2xl text-balance text-4xl leading-[1.05] font-semibold sm:text-6xl">
            <span className="text-fade">Find your next contribution.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-muted-foreground">
            Sign in with GitHub and get ranked issues from active projects
            that want your help.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signin"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-85 sm:w-auto"
            >
              <GitHubIcon className="h-4 w-4" />
              Get started
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border px-6 text-sm font-medium transition-colors hover:bg-muted/60 sm:w-auto"
            >
              View source
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

/** The app, as a window: sidebar plus the ranked matches list. */
function ProductShot() {
  return (
    <div className="relative mx-auto mt-16 max-w-5xl sm:mt-20">
      <div
        aria-hidden
        className="absolute -inset-x-8 -top-8 bottom-1/2 rounded-[40px] bg-[radial-gradient(ellipse_at_top,var(--glow),transparent_70%)] blur-2xl"
      />
      <div className="relative rounded-2xl border border-border bg-card/40 p-1.5 shadow-[0_40px_120px_-40px_rgb(0_0_0/0.6)] backdrop-blur">
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/25" />
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/25" />
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/25" />
            <span className="mx-auto rounded-md border border-border bg-muted/40 px-3 py-0.5 font-mono text-[0.7rem] text-muted-foreground">
              oss-engine / matches
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)]">
            <aside className="hidden border-r border-border p-3 md:block">
              {[
                [LayoutDashboard, "Dashboard", false],
                [ListOrdered, "Matches", true],
                [Sparkles, "Investigations", false],
                [MessageSquareText, "Pitches", false],
                [TerminalSquare, "Claude Code", false],
              ].map(([Icon, label, active]) => {
                const I = Icon as typeof LayoutDashboard;
                return (
                  <div
                    key={label as string}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm ${
                      active ? "bg-muted text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    <I className="h-4 w-4" />
                    {label as string}
                  </div>
                );
              })}
            </aside>
            <div className="p-4 text-left sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Your matches</p>
                  <p className="text-xs text-muted-foreground">
                    Ranked for Python · TypeScript · React
                  </p>
                </div>
                <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[0.7rem] text-muted-foreground">
                  difficulty: any
                </span>
              </div>
              <div className="mt-4 divide-y divide-border rounded-xl border border-border">
                {MOCK_MATCHES.map((m, i) => (
                  <div key={m.repo} className="flex gap-4 p-4">
                    <span className="pt-0.5 font-mono text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {m.repo} · {m.label}
                      </p>
                      <p className="mt-1 truncate font-medium">{m.title}</p>
                      <ScoreBars values={m.bars} />
                      {m.why && (
                        <p className="mt-3 hidden border-l-2 border-primary/50 pl-3 text-sm text-muted-foreground sm:block">
                          {m.why}
                        </p>
                      )}
                    </div>
                    <span className="h-fit shrink-0 rounded-full bg-primary/12 px-2.5 py-1 font-mono text-xs font-medium text-primary">
                      {m.score.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreBars({ values }: { values: number[] }) {
  return (
    <div className="mt-3 grid grid-cols-5 gap-2">
      {values.map((v, i) => (
        <div key={SCORE_LABELS[i]}>
          <div className="h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${v * 100}%` }} />
          </div>
          <p className="mt-1 hidden font-mono text-[0.6rem] tracking-wide text-muted-foreground uppercase sm:block">
            {SCORE_LABELS[i]}
          </p>
        </div>
      ))}
    </div>
  );
}

function BentoCard({
  icon: Icon,
  title,
  body,
  className = "",
  horizontal = false,
  children,
}: {
  icon: typeof Brain;
  title: string;
  body: string;
  className?: string;
  horizontal?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`surface flex flex-col gap-6 rounded-2xl p-6 sm:p-7 ${
        horizontal ? "lg:grid lg:grid-cols-2 lg:items-center lg:gap-10" : ""
      } ${className}`}
    >
      <div>
        <Icon className="h-5 w-5 text-primary" />
        <h3 className="mt-4 text-lg font-medium">{title}</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
      <div className={horizontal ? "" : "mt-auto"}>{children}</div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center border-border px-4 py-8 text-center odd:border-r sm:border-r sm:last:border-r-0">
      <dt className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{value}</dt>
      <dd className="mt-1.5 font-mono text-[0.68rem] tracking-wide text-muted-foreground uppercase">
        {label}
      </dd>
    </div>
  );
}
