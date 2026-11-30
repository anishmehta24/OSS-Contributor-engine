import Link from "next/link";
import type { Metadata } from "next";
import {
  CalendarClock,
  GitPullRequest,
  Mail,
  MessageSquareReply,
  TerminalSquare,
} from "lucide-react";
import { fapi } from "@/lib/api/server";
import type { MatchesResponse, SkillProfile } from "@/lib/api/types";
import { AutopilotSetup } from "@/components/claude-code/autopilot-setup";
import { AUTOPILOT_DOCS } from "@/lib/autopilot";

export const metadata: Metadata = { title: "Connect Claude Code" };

const JOBS = [
  {
    icon: MessageSquareReply,
    when: "every 4 hours",
    title: "Keeps your PRs moving",
    body: "Answers review comments, pushes the requested changes, and fixes merge conflicts and red CI.",
  },
  {
    icon: GitPullRequest,
    when: "twice a day",
    title: "Opens new PRs",
    body: "Picks an issue in a repo that fits you, writes the fix, runs the tests, and opens the PR, within a daily cap.",
  },
  {
    icon: Mail,
    when: "every morning",
    title: "Sends a digest",
    body: "What merged, what opened, who commented, and anything only you can do.",
  },
  {
    icon: CalendarClock,
    when: "weekly",
    title: "Finds new repos",
    body: "Searches for active projects that fit your languages and interests, and checks their AI policy and license.",
  },
];

const RULES: [string, React.ReactNode][] = [
  [
    "local",
    "It runs on your machine, with your GitHub login and your Claude Code plan. This site never sees your token: the page below only writes text for you to copy.",
  ],
  [
    "posts",
    <>
      It pushes and comments as you, on its own, within the caps.{" "}
      <code className="font-mono text-foreground">touch data/PAUSE</code> stops
      every job until you remove the file.
    </>,
  ],
  [
    "policy",
    "Projects whose AI policy rules out agents are skipped or kept to drafts, and a comment asking whether you're a bot freezes that repo.",
  ],
];

// Languages and domains only: the profile's "frameworks" are raw manifest
// package names (python-dotenv, react-dom, ...), which read badly as interests.
function interestsFrom(p: SkillProfile | null): string {
  if (!p) return "";
  return [...p.languages.slice(0, 3), ...p.domains.slice(0, 3)].join(", ");
}

function reposFrom(m: MatchesResponse | null): string[] {
  if (!m) return [];
  return [...new Set(m.matches.map((x) => x.repo_full_name))].slice(0, 8);
}

export default async function ClaudeCodePage() {
  // Best-effort prefill: signed out, no profile yet, or a backend that's down
  // all fall back to an empty form.
  const me = await fapi.me().catch(() => null);
  const [profile, matches] = me
    ? await Promise.all([
        fapi.profile().catch(() => null),
        fapi.matches({ top: 30 }).catch(() => null),
      ])
    : [null, null];
  const repos = reposFrom(matches);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 border-b border-border pb-8">
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <TerminalSquare className="size-3.5" />
          Connect Claude Code
        </p>
        <h1 className="mt-3 text-balance text-3xl font-medium sm:text-5xl">
          Run your open-source loop with{" "}
          <span className="italic text-primary">your own Claude Code</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          The engine finds issues that fit you. The autopilot does the daily
          work: a few scheduled jobs on your machine that run Claude Code
          headless and keep your contributions moving while you&apos;re away.
          Windows, macOS or Linux.
        </p>
      </header>

      <section aria-label="What it does" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
        {JOBS.map(({ icon: Icon, when, title, body }) => (
          <div key={title} className="bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-[18px]" />
              </span>
              <span className="font-mono text-[0.65rem] uppercase tracking-[0.15em] text-muted-foreground">
                {when}
              </span>
            </div>
            <h2 className="mt-4 text-lg font-medium">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </section>

      <ul className="mt-6 space-y-2.5 rounded-xl border border-border bg-muted/30 p-5 text-sm leading-relaxed text-muted-foreground">
        {RULES.map(([key, r]) => (
          <li key={key} className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            <span>{r}</span>
          </li>
        ))}
      </ul>

      <div className="mt-10 mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-medium">Set it up</h2>
        <p className="text-sm text-muted-foreground">
          {profile ? (
            <>Filled in from your profile{repos.length > 0 ? " and matches" : ""}.</>
          ) : me ? (
            <>
              <Link href="/profile" className="font-medium text-primary hover:underline">
                Build your profile
              </Link>{" "}
              to fill these in.
            </>
          ) : (
            <>
              <Link href="/signin" className="font-medium text-primary hover:underline">
                Sign in
              </Link>{" "}
              to fill these in from your profile and matches.
            </>
          )}
        </p>
      </div>

      <AutopilotSetup
        login={profile?.github_login ?? me?.github_login ?? ""}
        interests={interestsFrom(profile)}
        suggestedRepos={repos}
        // Not ticked by default: matches are issue-level and can point at small or
        // quiet repos; the autopilot's own weekly search checks activity first.
        preselected={[]}
      />

      <p className="mt-8 text-sm text-muted-foreground">
        Settings, caps, schedules, several accounts and troubleshooting are in{" "}
        <a
          href={AUTOPILOT_DOCS}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-primary hover:underline"
        >
          the autopilot README
        </a>
        .
      </p>
    </div>
  );
}
