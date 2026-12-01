import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { GitHubIcon } from "@/components/icons";
import { ButtonLink } from "@/components/button-link";
import { AgentOrbit } from "@/components/marketing/agent-orbit";
import { IsoCube, IsoGlyph, type IsoGlyphName } from "@/components/marketing/iso";
import { SectionBar } from "@/components/marketing/section-bar";
import { ClaudeCodeSection, ClaudeCodeTerminal } from "@/components/marketing/claude-code-section";

/** Sample rows for the engine's card. */
const MOCK_MATCHES = [
  { repo: "pandas-dev/pandas", title: "Improve error message for invalid frequency strings", score: 92 },
  { repo: "scikit-learn/scikit-learn", title: "Fix broken links in the documentation", score: 87 },
  { repo: "langgenius/dify", title: "Accept a session parameter instead of opening one per call", score: 84 },
];

const STEPS: { title: string; body: string; glyph: IsoGlyphName }[] = [
  {
    title: "Profile",
    glyph: "profile",
    body: "Reads your top GitHub repos for the languages, frameworks and domains you actually work in.",
  },
  {
    title: "Hunt",
    glyph: "hunt",
    body: "Finds open, unassigned beginner issues in active, well-starred projects that ask for help.",
  },
  {
    title: "Investigate",
    glyph: "investigate",
    body: "Four agents read the issue, map the repo and propose an approach in about fifteen seconds.",
  },
  {
    title: "Draft & ship",
    glyph: "ship",
    body: "Drafts a comment you'd post yourself. Run locally, the Pilot writes the patch and opens the PR.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Inner guides: the edges of the centre column. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-full max-w-2xl -translate-x-1/2 border-x border-border md:block"
        />
        <div className="relative px-5 pt-20 text-center sm:px-8 sm:pt-28">
          <p className="eyebrow">Five agents · Reads your GitHub</p>
          <h1 className="mx-auto mt-6 max-w-xl text-balance text-4xl leading-display font-medium sm:text-6xl">
            Open-source issues that fit your skills.
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-balance leading-relaxed text-muted-foreground sm:text-lg">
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
          <AgentOrbit className="mx-auto mt-4 max-w-3xl pb-10 sm:pb-6" />
        </div>
      </section>

      {/* The two products */}
      <section>
        <SectionBar index="01" label="Two ways to use it" />
        <div className="grid grid-cols-1 gap-3 p-3 sm:gap-4 sm:p-4 md:grid-cols-2">
          <ProductCard
            title="The engine, in your browser"
            body="Finds and ranks issues, investigates one, and drafts a comment. The Pilot writes a patch and opens a PR after you review the diff. You drive each step."
            action={
              <ButtonLink href="/signin" variant="outline" size="md">
                Sign in with GitHub <ArrowRight className="size-3.5" />
              </ButtonLink>
            }
          >
            <MatchesPreview />
          </ProductCard>
          <ProductCard
            title="Connect Claude Code, on your machine"
            body="Runs on a schedule and posts as you, within the caps, without asking each time. Use it for the steady upkeep, and the engine to choose what to work on."
            action={
              <ButtonLink href="/claude-code" variant="outline" size="md">
                Set it up <ArrowRight className="size-3.5" />
              </ButtonLink>
            }
          >
            <ClaudeCodeTerminal />
          </ProductCard>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-14">
        <SectionBar index="02" label="How it works" />
        <ol className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, body, glyph }, i) => (
            <li key={title} className="bg-background px-5 py-10 sm:px-8">
              <IsoGlyph name={glyph} className="size-20" />
              <p className="eyebrow mt-8">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-2 font-medium">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <ClaudeCodeSection />

      {/* Closing call to action */}
      <section className="border-t border-border">
        <div className="flex flex-col items-center justify-center gap-5 px-5 py-20 text-center sm:flex-row sm:gap-8 sm:px-8">
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 40 40" aria-hidden="true" className="size-9 shrink-0">
              <IsoCube x={20} y={20} s={17} solid />
            </svg>
            <h2 className="text-2xl font-medium">Find your next contribution.</h2>
          </div>
          <ButtonLink href="/signin">Get started</ButtonLink>
        </div>
      </section>
    </>
  );
}

/** A product panel: title and text at the top, a sample in the middle, one action. */
function ProductCard({
  title,
  body,
  action,
  children,
}: {
  title: string;
  body: string;
  action: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="flex flex-col rounded-lg border border-border bg-card p-6 sm:p-8">
      <h3 className="text-xl font-medium">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{body}</p>
      <div className="my-8 flex flex-1 flex-col justify-center">{children}</div>
      <div>{action}</div>
    </article>
  );
}

/** A static sample of the matches list. */
function MatchesPreview() {
  return (
    <div className="overflow-hidden rounded-md border border-border bg-background text-left">
      <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-2.5">
        <p className="shrink-0 text-xs font-medium">Your matches</p>
        <p className="truncate font-mono text-2xs text-muted-foreground">Python · TypeScript · React</p>
      </div>
      <ul className="divide-y divide-border">
        {MOCK_MATCHES.map((m, i) => (
          <li key={m.repo} className="flex items-center gap-4 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-2xs text-muted-foreground">{m.repo}</p>
              <p className="mt-0.5 truncate text-sm">{m.title}</p>
            </div>
            <span className={cn("shrink-0 font-mono text-sm tabular-nums", i === 0 && "text-brand")}>
              {m.score}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
