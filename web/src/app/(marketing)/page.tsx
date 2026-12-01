import { GitHubIcon } from "@/components/icons";
import { ButtonLink } from "@/components/button-link";
import { ClaudeCodeSection } from "@/components/marketing/claude-code-section";

/** Sample rows for the product preview under the hero. */
const MOCK_MATCHES = [
  { repo: "pandas-dev/pandas", title: "Improve error message for invalid frequency strings", score: 92 },
  { repo: "scikit-learn/scikit-learn", title: "Fix broken links in the documentation", score: 87 },
  { repo: "langgenius/dify", title: "Accept a session parameter instead of opening one per call", score: 84 },
];

const STEPS = [
  {
    title: "Profile",
    body: "Reads your top GitHub repos for the languages, frameworks and domains you actually work in.",
  },
  {
    title: "Hunt",
    body: "Finds open, unassigned beginner issues in active, well-starred projects that ask for help.",
  },
  {
    title: "Investigate",
    body: "Four agents read the issue, map the repo and propose an approach in about fifteen seconds.",
  },
  {
    title: "Draft & ship",
    body: "Drafts a comment you'd post yourself. Run locally, the Pilot writes the patch and opens the PR.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 pt-24 pb-20 text-center sm:pt-32">
        <h1 className="text-balance text-4xl leading-display font-semibold sm:text-6xl">
          Open-source issues
          <br className="hidden sm:block" />{" "}
          that fit your skills.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-balance text-lg leading-relaxed text-muted-foreground">
          Five agents read your GitHub, find issues in active projects that
          want help, investigate one, and draft the comment.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <ButtonLink href="/signin" block>
            <GitHubIcon className="size-4" />
            Sign in with GitHub
          </ButtonLink>
          <ButtonLink href="/claude-code" variant="outline" block>
            Connect Claude Code
          </ButtonLink>
        </div>

        <MatchesPreview />
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="eyebrow">How it works</h2>
          <ol className="mt-8 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ title, body }, i) => (
              <li key={title}>
                <span className="font-mono text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <ClaudeCodeSection />

      {/* Closing call to action */}
      <section className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-5 px-6 py-20 text-center sm:flex-row sm:gap-8">
          <h2 className="text-2xl font-semibold">Find your next contribution.</h2>
          <ButtonLink href="/signin">Get started</ButtonLink>
        </div>
      </section>
    </>
  );
}

/** A flat, static sample of the matches list. */
function MatchesPreview() {
  return (
    <div className="mx-auto mt-20 max-w-3xl overflow-hidden rounded-xl border border-border bg-card text-left">
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
        <p className="shrink-0 text-sm font-medium">Your matches</p>
        <p className="truncate font-mono text-2xs text-muted-foreground">Python · TypeScript · React</p>
      </div>
      <ul className="divide-y divide-border">
        {MOCK_MATCHES.map((m) => (
          <li key={m.repo} className="flex items-center gap-4 px-5 py-4">
            <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
              <p className="truncate font-mono text-xs text-muted-foreground sm:w-48 sm:shrink-0">
                {m.repo}
              </p>
              <p className="mt-1 truncate text-sm sm:mt-0">{m.title}</p>
            </div>
            <span className="shrink-0 font-mono text-sm tabular-nums">{m.score}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
