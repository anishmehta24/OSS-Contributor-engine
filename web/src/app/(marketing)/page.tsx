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
import { REPO_URL } from "@/lib/site";
import { Backdrop } from "@/components/backdrop";
import { GitHubIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { Panel, PanelBar, WindowDots } from "@/components/panel";
import { PillLink } from "@/components/pill-link";
import { ClaudeCodeSection } from "@/components/marketing/claude-code-section";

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

/** Profile chips in the bento; the first `PROFILE_TOP` are highlighted. */
const PROFILE_CHIPS = ["Python", "TypeScript", "React", "FastAPI", "Next.js", "pydantic", "backend", "AI agents"];
const PROFILE_TOP = 2;

const AGENT_STEPS = [
  { agent: "Code Explorer", note: "mapped 18 files · entry point found", done: true },
  { agent: "History Scanner", note: "3 related commits · 1 prior PR", done: true },
  { agent: "Approach Synth", note: "drafted a 4-step plan", done: true },
  { agent: "Pitch Writer", note: "composing comment…", done: false },
];

const MOCK_NAV = [
  { icon: LayoutDashboard, label: "Dashboard", active: false },
  { icon: ListOrdered, label: "Matches", active: true },
  { icon: Sparkles, label: "Investigations", active: false },
  { icon: MessageSquareText, label: "Pitches", active: false },
  { icon: TerminalSquare, label: "Claude Code", active: false },
];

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
        <Backdrop variant="hero" />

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
              <ArrowRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>

            <h1 className="mt-8 text-balance text-5xl leading-display font-semibold sm:text-7xl">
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
              <PillLink href="/signin" block className="shadow-sm">
                <GitHubIcon className="size-4" />
                Sign in with GitHub
              </PillLink>
              <PillLink href="/claude-code" variant="outline" block>
                <TerminalSquare className="size-4 text-primary" />
                Connect Claude Code
              </PillLink>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                <GitHubIcon className="size-3.5" />
                Star on GitHub
              </a>
              <Link
                href="#how-it-works"
                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
              >
                See how it works <ArrowRight className="size-3.5" />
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
          <h2 className="max-w-3xl text-3xl leading-heading font-semibold sm:text-5xl">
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
                <Icon className="size-5 text-primary" />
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
          <h2 className="mt-4 max-w-3xl text-3xl leading-heading font-semibold sm:text-5xl">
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
                {PROFILE_CHIPS.map((chip, i) => (
                  <span
                    key={chip}
                    className={`rounded-full border px-2.5 py-1 font-mono text-2xs ${
                      i < PROFILE_TOP
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {chip}
                  </span>
                ))}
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
                  <Check className="size-3.5 text-success" />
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
              <Panel className="p-4 text-code">
                <div className="mb-3 flex items-center gap-2">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                  </span>
                  <span className="text-panel-foreground">Investigating pandas-dev/pandas#61204</span>
                  <span className="ml-auto text-panel-faint">~15s</span>
                </div>
                <div className="space-y-2">
                  {AGENT_STEPS.map(({ agent, note, done }) => (
                    <div key={agent} className="flex items-center gap-3">
                      <span
                        className={`grid size-4 shrink-0 place-items-center rounded-full ${
                          done ? "bg-primary/25 text-primary" : "bg-panel-subtle text-panel-muted"
                        }`}
                      >
                        {done ? (
                          <Check className="size-2.5" strokeWidth={3} />
                        ) : (
                          <span className="size-1.5 animate-pulse rounded-full bg-current" />
                        )}
                      </span>
                      <span className="text-panel-foreground">{agent}</span>
                      <span className="ml-auto truncate text-panel-faint">{note}</span>
                    </div>
                  ))}
                </div>
              </Panel>
            </BentoCard>

            <BentoCard
              className="lg:col-span-6"
              icon={FileDiff}
              title="The Pilot opens the PR"
              body="Run it locally and the Pilot writes the patch in a Docker sandbox, runs the project's tests, and opens the pull request from your account once you approve the diff."
              horizontal
            >
              <Panel className="text-xs">
                <PanelBar className="justify-between py-2">
                  <span>pandas/_libs/tslibs/offsets.pyx</span>
                  <span className="text-success">+3 −1</span>
                </PanelBar>
                <div className="space-y-0.5 p-3 leading-relaxed">
                  <p className="text-panel-faint">  if not match:</p>
                  <p className="bg-diff-del/10 text-diff-del">−     raise ValueError(INVALID_FREQ_ERR_MSG)</p>
                  <p className="bg-diff-add/10 text-diff-add">+     raise ValueError(</p>
                  <p className="bg-diff-add/10 text-diff-add">+         INVALID_FREQ_ERR_MSG.format(freq))</p>
                </div>
                <div className="flex items-center gap-2 border-t border-panel-border px-4 py-2">
                  <Check className="size-3.5 text-success" />
                  412 tests passed
                  <span className="ml-auto rounded-full bg-primary/20 px-2 py-0.5 text-primary">
                    PR opened
                  </span>
                </div>
              </Panel>
            </BentoCard>
          </div>
        </div>
      </section>

      {/* Connect Claude Code */}
      <ClaudeCodeSection />

      {/* Closing CTA */}
      <section className="relative overflow-hidden border-t border-border">
        <Backdrop />
        <div className="relative mx-auto max-w-6xl px-6 py-28 text-center sm:py-36">
          <LogoMark className="mx-auto size-12" />
          <h2 className="mx-auto mt-8 max-w-2xl text-balance text-4xl leading-display font-semibold sm:text-6xl">
            <span className="text-fade">Find your next contribution.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-muted-foreground">
            Sign in with GitHub and get ranked issues from active projects
            that want your help.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PillLink href="/signin" block>
              <GitHubIcon className="size-4" />
              Get started
            </PillLink>
            <PillLink href={REPO_URL} external variant="outline" block>
              View source
            </PillLink>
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
      <div aria-hidden className="bg-glow absolute -inset-x-8 -top-8 bottom-1/2 rounded-4xl blur-2xl" />
      <div className="relative rounded-2xl border border-border bg-card/40 p-1.5 shadow-float backdrop-blur">
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <WindowDots className="text-muted-foreground/25" />
            <span className="mx-auto rounded-md border border-border bg-muted/40 px-3 py-0.5 font-mono text-2xs text-muted-foreground">
              oss-engine / matches
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[auto_minmax(0,1fr)]">
            <aside className="hidden w-50 border-r border-border p-3 md:block">
              {MOCK_NAV.map(({ icon: Icon, label, active }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm ${
                    active ? "bg-muted text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Icon className="size-4" />
                  {label}
                </div>
              ))}
            </aside>
            <div className="p-4 text-left sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Your matches</p>
                  <p className="text-xs text-muted-foreground">
                    Ranked for Python · TypeScript · React
                  </p>
                </div>
                <span className="rounded-full border border-border px-2.5 py-1 font-mono text-2xs text-muted-foreground">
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
          <p className="mt-1 hidden font-mono text-3xs tracking-wide text-muted-foreground uppercase sm:block">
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
        <Icon className="size-5 text-primary" />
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
      <dd className="eyebrow mt-1.5">{label}</dd>
    </div>
  );
}
