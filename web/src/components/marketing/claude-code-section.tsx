import { ArrowRight } from "lucide-react";
import { AUTOPILOT_DOCS } from "@/lib/autopilot";
import { ButtonLink } from "@/components/button-link";
import { Panel, PanelBar } from "@/components/panel";

const JOBS = [
  {
    when: "Every 4 hours",
    title: "Keeps your PRs moving",
    body: "Replies to new review comments, pushes the requested changes, fixes merge conflicts and red CI, and answers comments on issues you opened.",
  },
  {
    when: "10:00 and 18:00",
    title: "Opens new PRs",
    body: "Picks an issue in a repo that fits you, writes the fix, runs the tests, and opens the PR. Repos where you've already merged come first.",
  },
  {
    when: "Every morning",
    title: "Sends you a digest",
    body: "What merged, opened or closed, who commented and what they said, follow-ups on PRs idle 10+ days, and anything only you can do.",
  },
  {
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

const code = (c: string) => <code className="font-mono text-code text-foreground">{c}</code>;

const GUARDRAILS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Daily caps, counted on GitHub",
    body: "2 new PRs per 24 hours by default, one per run, each in a different repo. PRs you open by hand count too.",
  },
  {
    title: "Follows each repo's AI policy",
    body: "Projects that rule out agents are skipped, or kept to drafts that you post in your own words.",
  },
  {
    title: "Freezes on pushback",
    body: "A comment asking whether you're a bot stops all work in that repo until you unfreeze it.",
  },
  {
    title: "Pause any time",
    body: <>{code("touch data/PAUSE")} stops every job, and {code("./schedule.sh remove")} takes them off the timer.</>,
  },
  {
    title: "Budget per call",
    body: "Each Claude call has a spending cap, and usage limits are waited out instead of retried in a loop.",
  },
  {
    title: "Everything in one live log",
    body: <>Every command, edit and comment as it happens. Follow it with {code("./watch.sh")}.</>,
  },
];

const ENGINE_VS_AUTOPILOT = [
  {
    title: "The engine, in your browser",
    body: "Finds and ranks issues, investigates one, and drafts a comment. The Pilot writes a patch and opens a PR after you review the diff. You drive each step.",
  },
  {
    title: "Connect Claude Code, on your machine",
    body: "Runs on a schedule and posts as you, within the caps, without asking each time. Use it for the steady upkeep, and the engine to choose what to work on.",
  },
];

/**
 * Landing-page section for Connect Claude Code (the autopilot in autopilot/):
 * what it is, what runs when, how setup works, its guardrails, and how it
 * differs from the engine. Plain lists; the setup itself is on /claude-code.
 */
export function ClaudeCodeSection() {
  return (
    <section id="claude-code" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto max-w-5xl px-6 py-20">
        {/* What it is */}
        <div className="grid grid-cols-1 items-start gap-12 md:grid-cols-2">
          <div>
            <h2 className="eyebrow">Connect Claude Code</h2>
            <p className="mt-6 text-3xl leading-heading font-semibold text-balance">
              Let your own Claude Code run the daily loop.
            </p>
            <p className="mt-5 leading-relaxed text-muted-foreground">
              Finding a good issue is only the start. After that comes the
              daily work: answering reviews, fixing red CI, resolving
              conflicts, nudging PRs nobody has looked at, and finding the next
              issue. Connect Claude Code sets up a few scheduled jobs on your
              machine that run your own Claude Code in the background and do
              that work as your GitHub account.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Nothing runs on our servers. The jobs use your GitHub login and
              your Claude Code plan, and this site never sees your token.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/claude-code">Set it up</ButtonLink>
              <a
                href={AUTOPILOT_DOCS}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Read the docs <ArrowRight className="size-3.5" />
              </a>
            </div>
          </div>

          {/* Setup, then the jobs at work */}
          <Panel>
            <PanelBar className="text-xs text-panel-faint">~/OSS-Contributor-engine/autopilot</PanelBar>
            <div className="space-y-1.5 overflow-x-auto p-5 text-code">
              <p className="text-panel-foreground">
                <span className="text-primary">$</span> ./setup.sh --login octocat --prs-per-day 2
              </p>
              <p>  ok  git, Python 3.12, gh (octocat), Claude Code</p>
              <p>  wrote local/config.sh, scheduled 5 jobs</p>
              <p className="pt-2 text-panel-foreground">
                <span className="text-primary">$</span> ./watch.sh
              </p>
              <p>[08:00] reviews: 1 item needs attention</p>
              <p>[08:04] <span className="text-panel-foreground">GITHUB&gt;</span> git push, gh pr comment 238</p>
              <p>[09:00] status: digest written, 2 merged</p>
              <p>[10:12] contribute: tests pass, opened widgets#241</p>
            </div>
          </Panel>
        </div>

        {/* What runs, and when */}
        <div className="mt-20">
          <h3 className="eyebrow">What runs, and when</h3>
          <dl className="mt-6 divide-y divide-border border-y border-border">
            {JOBS.map(({ when, title, body }) => (
              <div key={title} className="gap-6 py-5 sm:flex">
                <dt className="font-mono text-xs text-muted-foreground sm:w-40 sm:shrink-0 sm:pt-0.5">
                  {when}
                </dt>
                <dd className="mt-1 sm:mt-0">
                  <p className="font-medium">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">
            Default times. Every time and cap is a setting you can change.
          </p>
        </div>

        {/* Setup + guardrails */}
        <div className="mt-20 grid grid-cols-1 gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <h3 className="eyebrow">Set up in three steps</h3>
            <ol className="mt-6 space-y-6">
              {STEPS.map(({ title, body }, i) => (
                <li key={title} className="flex gap-4">
                  <span className="font-mono text-xs leading-6 text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="font-medium">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
              Windows (Git Bash), macOS and Linux. The jobs are scheduled with
              Task Scheduler or cron, so they keep going with the terminal
              closed.
            </p>
          </div>

          <div className="lg:col-span-3">
            <h3 className="eyebrow">Guardrails built in</h3>
            <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
              {GUARDRAILS.map(({ title, body }) => (
                <li key={title}>
                  <p className="text-sm font-medium">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* How it differs from the engine */}
        <div className="mt-20 grid grid-cols-1 gap-8 border-t border-border pt-10 md:grid-cols-2">
          {ENGINE_VS_AUTOPILOT.map(({ title, body }) => (
            <div key={title}>
              <p className="font-medium">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
