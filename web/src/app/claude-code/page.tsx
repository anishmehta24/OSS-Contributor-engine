import Link from "next/link";
import type { Metadata } from "next";
import {
  CalendarClock,
  GitPullRequest,
  Mail,
  MessageSquareReply,
  TerminalSquare,
  Users,
} from "lucide-react";
import { fapi } from "@/lib/api/server";
import type { MatchesResponse, SkillProfile } from "@/lib/api/types";
import { ModuleHead, PageHead, SectionHead } from "@/components/board";
import { AutopilotSetup } from "@/components/claude-code/autopilot-setup";
import { AUTOPILOT_DOCS, COMMUNITY_GUIDE } from "@/lib/autopilot";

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
  {
    icon: Users,
    when: "daily, after 3 merged PRs",
    title: "Grows your place in the community",
    body: "Once you have 3 merged PRs in a project, it keeps notes on where the community talks, who the maintainers are and what they want help with. Then it suggests what you could do next, with a draft: an intro, a thank-you, asking for a bigger issue, the next step on the contributor ladder. It never messages anyone for you.",
  },
];

const SOURCES = [
  ["Slack", "Reads public channels of the workspaces you connect: announcements, roadmap talk, help wanted, mentions of you."],
  ["Discord", "Reads servers your bot was invited to. Without one, it uses public mirrors such as forums and Answer Overflow."],
  ["LinkedIn", "Optional. Looks up the maintainers you work with, a few at a time. The views show on their profiles."],
] as const;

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
      <PageHead
        icon={TerminalSquare}
        label="Connect Claude Code"
        title="Run your open-source loop with your own Claude Code"
      >
        <p className="text-lg">
          The engine finds issues that fit you. The autopilot does the daily
          work: a few scheduled jobs on your machine that run Claude Code
          headless and keep your contributions moving while you&apos;re away.
          Windows, macOS or Linux.
        </p>
      </PageHead>

      <section aria-label="What it does" className="grid gap-5 sm:grid-cols-2">
        {JOBS.map(({ icon: Icon, when, title, body }, i) => (
          <div
            key={title}
            className={i === JOBS.length - 1 && JOBS.length % 2 ? "module p-5 sm:col-span-2" : "module p-5"}
          >
            <ModuleHead>
              <Icon /> {when}
            </ModuleHead>
            <h2 className="display-caps mt-6 text-2xl leading-none">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </section>

      <ul aria-label="How it behaves" className="mt-5 grid gap-5 md:grid-cols-3">
        {RULES.map(([key, r]) => (
          <li key={key} className="module p-5">
            <ModuleHead>{key}</ModuleHead>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{r}</p>
          </li>
        ))}
      </ul>

      <SectionHead index="01" label="Set it up" className="mt-14" />
      <p className="mt-3 mb-6 text-sm text-muted-foreground">
        {profile ? (
          <>Filled in from your profile{repos.length > 0 ? " and matches" : ""}.</>
        ) : me ? (
          <>
            <Link href="/profile" className="font-medium text-brand hover:underline">
              Build your profile
            </Link>{" "}
            to fill these in.
          </>
        ) : (
          <>
            <Link href="/signin" className="font-medium text-brand hover:underline">
              Sign in
            </Link>{" "}
            to fill these in from your profile and matches.
          </>
        )}
      </p>

      <AutopilotSetup
        login={profile?.github_login ?? me?.github_login ?? ""}
        interests={interestsFrom(profile)}
        suggestedRepos={repos}
        // Not ticked by default: matches are issue-level and can point at small or
        // quiet repos; the autopilot's own weekly search checks activity first.
        preselected={[]}
      />

      <SectionHead index="02" label="Connect your community tools" className="mt-14" />
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Optional. The community job works from GitHub and public pages alone.
        Connect these to Claude Code and it sees more. It only gets their read
        tools, so it can&apos;t send, react or join anything.
      </p>
      <dl className="module mt-6 divide-y divide-border">
        {SOURCES.map(([name, body]) => (
          <div key={name} className="gap-6 px-5 py-4 sm:flex">
            <dt className="font-mono text-xs uppercase text-muted-foreground sm:w-28 sm:shrink-0 sm:pt-0.5">
              {name}
            </dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground sm:mt-0">{body}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">
        Step-by-step setup for each one is in{" "}
        <a
          href={COMMUNITY_GUIDE}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-brand hover:underline"
        >
          the community tools guide
        </a>
        .
      </p>

      <p className="mt-8 text-sm text-muted-foreground">
        Settings, caps, schedules, several accounts and troubleshooting are in{" "}
        <a
          href={AUTOPILOT_DOCS}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-brand hover:underline"
        >
          the autopilot README
        </a>
        .
      </p>
    </div>
  );
}
