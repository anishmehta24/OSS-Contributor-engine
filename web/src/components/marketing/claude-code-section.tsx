import { ArrowRight } from "lucide-react";
import { AUTOPILOT_DOCS } from "@/lib/autopilot";
import { ButtonLink } from "@/components/button-link";
import { Panel, PanelBar } from "@/components/panel";
import { Led, ModuleHead, SectionHead } from "@/components/board";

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
  {
    when: "Daily at 12:00",
    title: "Helps you grow in each community",
    body: "After 3 merged PRs in a project, it keeps notes on its channels, maintainers and what they want help with, from GitHub, the web, and Slack, Discord or LinkedIn if you connect them. Then it suggests your next step, with a draft you send yourself.",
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
    body: "Projects that rule out agents are skipped or kept to drafts, and a comment asking whether you're a bot stops all work in that repo until you unfreeze it.",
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
    title: "Never speaks for you in chat",
    body: "The community job only gets read tools for Slack, Discord and LinkedIn. Intros, thank-yous and connection requests come to you as drafts.",
  },
  {
    title: "Everything in one live log",
    body: <>Every command, edit and comment as it happens. Follow it with {code("./watch.sh")}.</>,
  },
];

/** Setup, then the jobs at work: a sample of the live log. */
export function ClaudeCodeTerminal() {
  return (
    <Panel>
      <PanelBar className="text-xs text-panel-faint">~/OSS-Contributor-engine/autopilot</PanelBar>
      <div className="space-y-1.5 overflow-x-auto p-5 text-code">
        <p className="text-panel-foreground">
          <span className="text-brand">$</span> ./setup.sh --login octocat --prs-per-day 2
        </p>
        <p>  ok  git, Python 3.12, gh (octocat), Claude Code</p>
        <p>  wrote local/config.sh, scheduled 6 jobs</p>
        <p className="pt-2 text-panel-foreground">
          <span className="text-brand">$</span> ./watch.sh
        </p>
        <p>[08:00] reviews: 1 item needs attention</p>
        <p>[08:04] <span className="text-panel-foreground">GITHUB&gt;</span> git push, gh pr comment 238</p>
        <p>[09:00] status: digest written, 2 merged</p>
        <p>[10:12] contribute: tests pass, opened widgets#241</p>
        <p>[12:06] community: brief for 3 projects, 2 things to do</p>
      </div>
    </Panel>
  );
}

/**
 * Landing-page section for Connect Claude Code (the autopilot in autopilot/):
 * what it is, what runs when, how setup works and its guardrails. The setup
 * itself is on /claude-code.
 */
export function ClaudeCodeSection() {
  return (
    <section id="claude-code" className="scroll-mt-16 pb-16 sm:pb-24">
      <SectionHead index="03" label="Connect Claude Code" />

      {/* What it is */}
      <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2">
        <div>
          <p className="display-caps text-4xl leading-none text-balance sm:text-5xl">
            Let your own Claude Code run the daily loop.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <ButtonLink href="/claude-code">Set it up</ButtonLink>
            <a
              href={AUTOPILOT_DOCS}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 ease-in-out hover:text-foreground"
            >
              Read the docs <ArrowRight className="size-3.5" />
            </a>
          </div>
        </div>
        <div>
          <p className="leading-relaxed text-muted-foreground">
            Finding a good issue is only the start. After that comes the daily
            work: answering reviews, fixing red CI, resolving conflicts,
            nudging PRs nobody has looked at, and finding the next issue.
            Connect Claude Code sets up a few scheduled jobs on your machine
            that run your own Claude Code in the background and do that work
            as your GitHub account.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Nothing runs on our servers. The jobs use your GitHub login and
            your Claude Code plan, and this site never sees your token.
          </p>
        </div>
      </div>

      {/* What runs, and when */}
      <SectionHead as="h3" index="03.1" label="What runs, and when" className="mt-16" />
      <dl className="module mt-6 divide-y divide-border">
        {JOBS.map(({ when, title, body }) => (
          <div key={title} className="gap-6 px-5 py-5 sm:flex sm:px-6">
            <dt className="flex items-center gap-2.5 font-mono text-xs text-muted-foreground sm:w-44 sm:shrink-0 sm:items-start sm:pt-0.5">
              <Led className="sm:mt-1" />
              {when}
            </dt>
            <dd className="mt-2 max-w-2xl sm:mt-0">
              <p className="font-medium">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">
        Default times. Every time and cap is a setting you can change.
      </p>

      {/* Setup */}
      <SectionHead as="h3" index="03.2" label="Set up in three steps" className="mt-16" />
      <ol className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        {STEPS.map(({ title, body }, i) => (
          <li key={title} className="module p-6">
            <ModuleHead off>{String(i + 1).padStart(2, "0")}</ModuleHead>
            <p className="display-caps mt-6 text-xl leading-tight">{title}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Windows (Git Bash), macOS and Linux. The jobs are scheduled with Task
        Scheduler or cron, so they keep going with the terminal closed.
      </p>

      {/* Guardrails */}
      <SectionHead as="h3" index="03.3" label="Guardrails built in" className="mt-16" />
      <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GUARDRAILS.map(({ title, body }) => (
          <li key={title} className="module p-5">
            <p className="flex items-center gap-2.5 text-sm font-medium">
              <Led />
              {title}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
