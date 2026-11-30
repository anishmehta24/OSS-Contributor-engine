import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CirclePause,
  Gauge,
  GitPullRequest,
  Laptop,
  Mail,
  MessageSquareReply,
  ScrollText,
  ShieldCheck,
  Snowflake,
  TerminalSquare,
  Wallet,
} from "lucide-react";
import { AUTOPILOT_DOCS } from "@/lib/autopilot";

const JOBS = [
  {
    icon: MessageSquareReply,
    when: "Every 4 hours",
    title: "Keeps your PRs moving",
    body: "Replies to new review comments, pushes the requested changes, fixes merge conflicts and red CI, and answers comments on issues you opened.",
  },
  {
    icon: GitPullRequest,
    when: "10:00 and 18:00",
    title: "Opens new PRs",
    body: "Picks an issue in a repo that fits you, writes the fix, runs the tests, and opens the PR. Repos where you've already merged come first.",
  },
  {
    icon: Mail,
    when: "Every morning",
    title: "Sends you a digest",
    body: "What merged, opened or closed, who commented and what they said, follow-ups on PRs idle 10+ days, and anything only you can do.",
  },
  {
    icon: CalendarClock,
    when: "Sundays",
    title: "Finds new repos",
    body: "Searches for active projects that fit your languages and interests, and checks their outside merge rate, AI policy and license.",
  },
];

const STEPS = [
  {
    title: "Install the tools",
    body: "git, Python, the GitHub CLI and Claude Code. The setup page gives one command per OS.",
  },
  {
    title: "Choose what it works on",
    body: "Your account, PRs per day, interests and repos, filled in from your profile and matches when you're signed in.",
  },
  {
    title: "Paste one prompt into Claude Code",
    body: "It clones the repo, runs the setup, installs anything missing, and asks only for what needs you. Or run the commands yourself.",
  },
];

const code = (c: string) => <code className="font-mono text-[0.8rem] text-foreground">{c}</code>;

const GUARDRAILS: { icon: typeof Gauge; title: string; body: React.ReactNode }[] = [
  {
    icon: Gauge,
    title: "Daily caps, counted on GitHub",
    body: "2 new PRs per 24 hours by default, one per run, each in a different repo. PRs you open by hand count too.",
  },
  {
    icon: ShieldCheck,
    title: "Follows each repo's AI policy",
    body: "Projects that rule out agents are skipped, or kept to drafts that you post in your own words.",
  },
  {
    icon: Snowflake,
    title: "Freezes on pushback",
    body: "A comment asking whether you're a bot stops all work in that repo until you unfreeze it.",
  },
  {
    icon: CirclePause,
    title: "Pause any time",
    body: <>{code("touch data/PAUSE")} stops every job, and {code("./schedule.sh remove")} takes them off the timer.</>,
  },
  {
    icon: Wallet,
    title: "Budget per call",
    body: "Each Claude call has a spending cap, and usage limits are waited out instead of retried in a loop.",
  },
  {
    icon: ScrollText,
    title: "Everything in one live log",
    body: <>Every command, edit and comment as it happens. Follow it with {code("./watch.sh")}.</>,
  },
];

/**
 * Landing-page section for Connect Claude Code (the autopilot in autopilot/):
 * what it is, what runs when, how setup works, its guardrails, and how it
 * differs from the engine itself. Links to /claude-code for the setup.
 */
export function ClaudeCodeSection() {
  return (
    <section id="claude-code" className="scroll-mt-14 border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        {/* What it is */}
        <div className="grid items-center gap-12 md:grid-cols-2 lg:gap-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-primary">
              <TerminalSquare className="h-3.5 w-3.5" />
              New · Connect Claude Code
            </span>
            <h2 className="mt-6 text-balance text-4xl font-medium leading-[1.05] sm:text-5xl">
              Let your own Claude Code run the daily loop.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
              Finding a good issue is only the start. After that comes the
              daily work: answering reviews, fixing red CI, resolving
              conflicts, nudging PRs nobody has looked at, and finding the next
              issue. Connect Claude Code sets up a few scheduled jobs on your
              machine that run your own Claude Code in the background and do
              that work as your GitHub account.
            </p>
            <p className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
              <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              Nothing runs on our servers. The jobs use your GitHub login and
              your Claude Code plan, and this site never sees your token.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/claude-code"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                <TerminalSquare className="h-4 w-4" />
                Connect Claude Code
              </Link>
              <a
                href={AUTOPILOT_DOCS}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                Read the docs <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Terminal preview: setup, then the jobs at work */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[oklch(0.17_0.008_320)] shadow-[0_28px_80px_-28px_oklch(0.2_0.06_330/0.55)]">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-white/15" />
              <span className="h-3 w-3 rounded-full bg-white/15" />
              <span className="h-3 w-3 rounded-full bg-white/15" />
              <span className="ml-3 font-mono text-xs text-white/40">
                ~/OSS-Contributor-engine/autopilot
              </span>
            </div>
            <div className="space-y-1.5 overflow-x-auto p-5 font-mono text-[0.78rem] leading-relaxed text-white/60">
              <p className="text-white/90">
                <span className="text-primary">$</span> ./setup.sh --login octocat --prs-per-day 2
              </p>
              <p>  ok  git, Python 3.12, gh (octocat), Claude Code</p>
              <p>  wrote local/config.sh, scheduled 5 jobs</p>
              <p className="pt-2 text-white/90">
                <span className="text-primary">$</span> ./watch.sh
              </p>
              <p>[08:00] reviews: 1 item needs attention</p>
              <p>[08:04] <span className="text-white/90">GITHUB&gt;</span> git push, gh pr comment 238</p>
              <p>[09:00] status: digest written, 2 merged</p>
              <p>[10:12] contribute: tests pass, opened widgets#241</p>
            </div>
          </div>
        </div>

        {/* What runs, and when */}
        <div className="mt-20">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">
            What runs, and when
          </p>
          <div className="mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {JOBS.map(({ icon: Icon, when, title, body }) => (
              <div key={title} className="bg-card p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-right font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
                    {when}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Default times. Every time and cap is a setting you can change.
          </p>
        </div>

        {/* Setup + guardrails */}
        <div className="mt-16 grid gap-6 lg:grid-cols-5">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-7 lg:col-span-2">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">
              Set up in three steps
            </p>
            <ol className="mt-6 space-y-6">
              {STEPS.map(({ title, body }, i) => (
                <li key={title} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-mono text-sm font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-medium">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">
              Windows (Git Bash), macOS and Linux. The jobs are scheduled with
              Task Scheduler or cron, so they keep going with the terminal
              closed.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 sm:p-7 lg:col-span-3">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">
              Guardrails built in
            </p>
            <ul className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {GUARDRAILS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-medium">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* How it differs from the engine */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-7">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">
              The engine · in your browser
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Finds and ranks issues, investigates one, and drafts a comment.
              The Pilot writes a patch and opens a PR after you review the
              diff. <span className="text-foreground">You drive each step.</span>
            </p>
          </div>
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 sm:p-7">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
              Connect Claude Code · on your machine
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Runs on a schedule and posts as you, within the caps, without
              asking each time.{" "}
              <span className="text-foreground">
                Use it for the steady upkeep, and the engine to choose what to
                work on.
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
