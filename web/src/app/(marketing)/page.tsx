import {
  ArrowRight,
  Fingerprint,
  GitPullRequestArrow,
  Globe,
  Radar,
  ScanSearch,
  SquareTerminal,
  type LucideIcon,
} from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { ModuleHead, SectionHead, Slot, Ticket } from "@/components/board";
import { SignalBoard } from "@/components/marketing/signal-board";
import { ClaudeCodeSection, ClaudeCodeTerminal } from "@/components/marketing/claude-code-section";

/** Sample rows for the engine's card. */
const MOCK_MATCHES = [
  { repo: "pandas-dev/pandas", title: "Improve error message for invalid frequency strings", score: 92 },
  { repo: "scikit-learn/scikit-learn", title: "Fix broken links in the documentation", score: 87 },
  { repo: "langgenius/dify", title: "Accept a session parameter instead of opening one per call", score: 84 },
];

const STEPS: { title: string; body: string; icon: LucideIcon }[] = [
  {
    title: "Profile",
    icon: Fingerprint,
    body: "Reads your top GitHub repos for the languages, frameworks and domains you actually work in.",
  },
  {
    title: "Hunt",
    icon: Radar,
    body: "Finds open, unassigned beginner issues in active, well-starred projects that ask for help.",
  },
  {
    title: "Investigate",
    icon: ScanSearch,
    body: "Four agents read the issue, map the repo and propose an approach in about fifteen seconds.",
  },
  {
    title: "Draft & ship",
    icon: GitPullRequestArrow,
    body: "Drafts a comment you'd post yourself. Run locally, the Pilot writes the patch and opens the PR.",
  },
];

/** Vertical rhythm between landing-page sections. */
const SECTION = "py-16 sm:py-24";

export default function LandingPage() {
  return (
    <>
      <SignalBoard />

      {/* The two products */}
      <section className={SECTION}>
        <SectionHead index="01" label="Two ways to use it" />
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          <ProductModule
            plate={<><Globe /> Web</>}
            title="The engine, in your browser"
            body="Finds and ranks issues, investigates one, and drafts a comment. The Pilot writes a patch and opens a PR after you review the diff. You drive each step."
            action={
              <ButtonLink href="/signin" variant="outline" size="md">
                Sign in with GitHub <ArrowRight className="size-3.5" />
              </ButtonLink>
            }
          >
            <MatchesPrintout />
          </ProductModule>
          <ProductModule
            plate={<><SquareTerminal /> Local</>}
            title="Connect Claude Code, on your machine"
            body="Runs on a schedule and posts as you, within the caps, without asking each time. Use it for the steady upkeep, and the engine to choose what to work on."
            action={
              <ButtonLink href="/claude-code" variant="outline" size="md">
                Set it up <ArrowRight className="size-3.5" />
              </ButtonLink>
            }
          >
            <ClaudeCodeTerminal />
          </ProductModule>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className={`scroll-mt-16 ${SECTION} pt-0 sm:pt-0`}>
        <SectionHead index="02" label="How it works" />
        <div className="relative mt-8">
          {/* The bus the steps sit on, with a pulse running step to step. */}
          <div aria-hidden="true" className="absolute inset-x-0 top-9 hidden h-px overflow-hidden bg-trace lg:block">
            <span className="bus-run block h-px w-1/10 bg-linear-to-r from-transparent via-signal to-transparent" />
          </div>
          <ol className="relative grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {STEPS.map(({ title, body, icon: Icon }, i) => (
              <li key={title} className="module p-6">
                <ModuleHead>
                  <Icon />
                  <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                </ModuleHead>
                <h3 className="display-caps mt-8 text-2xl leading-none">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <ClaudeCodeSection />

      {/* Closing call to action: one more ticket. */}
      <section className={`${SECTION} pt-0 sm:pt-0`}>
        <div className="mx-auto max-w-md">
          <Slot />
          <Ticket className="mx-auto -mt-2 w-11/12">
            <div className="flex flex-col items-center pb-4 text-center">
              <p className="eyebrow text-paper-muted">OSS Engine</p>
              <h2 className="mt-3 font-serif text-4xl leading-none font-normal tracking-normal text-balance">
                Find your next contribution.
              </h2>
              <ButtonLink href="/signin" className="mt-6">
                Get started
              </ButtonLink>
            </div>
          </Ticket>
        </div>
      </section>
    </>
  );
}

/** A product module: plate and light, name, text, a sample, one action. */
function ProductModule({
  plate,
  title,
  body,
  action,
  children,
}: {
  plate: React.ReactNode;
  title: string;
  body: string;
  action: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="module flex flex-col p-6 sm:p-8">
      <ModuleHead>{plate}</ModuleHead>
      <h3 className="display-caps mt-8 text-3xl leading-none text-balance">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{body}</p>
      <div className="my-8 flex flex-1 flex-col justify-center">{children}</div>
      <div>{action}</div>
    </article>
  );
}

/** A static sample of the matches list, printed. */
function MatchesPrintout() {
  return (
    <div>
      <Slot />
      <Ticket className="mx-auto -mt-2 w-11/12">
        <div className="flex items-center justify-between gap-4 border-b border-dashed border-paper-muted/40 pb-2">
          <p className="eyebrow shrink-0 text-paper-foreground">Your matches</p>
          <p className="truncate font-mono text-2xs text-paper-muted">Python · TypeScript · React</p>
        </div>
        <ul className="divide-y divide-dashed divide-paper-muted/30">
          {MOCK_MATCHES.map((m) => (
            <li key={m.repo} className="flex items-center gap-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-2xs text-paper-muted">{m.repo}</p>
                <p className="mt-0.5 truncate text-sm">{m.title}</p>
              </div>
              <span className="shrink-0 font-mono text-sm text-paper-accent tabular-nums">{m.score}</span>
            </li>
          ))}
        </ul>
      </Ticket>
    </div>
  );
}
