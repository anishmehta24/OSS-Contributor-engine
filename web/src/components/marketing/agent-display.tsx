"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const AGENTS = [
  { name: "Skill profiler", does: "Reads your top repos for languages, frameworks and domains." },
  { name: "Issue hunter", does: "Finds open beginner issues in active, well-starred projects." },
  { name: "Triager", does: "Ranks them by fit and drops stale or idle ones." },
  { name: "Investigator", does: "Reads the issue, maps the repo, proposes an approach." },
  { name: "Pitch writer", does: "Drafts the comment you'd post to claim it." },
];

/** How long each agent stays on the display before the next one. */
const STEP_MS = 3200;

const ARROW =
  "grid w-9 shrink-0 place-items-center rounded-md bg-panel-subtle text-panel-muted transition-colors duration-200 ease-in-out hover:text-panel-foreground";

/**
 * The hero's dark display: steps through the five agents. It advances on
 * its own, stops while the pointer or focus is on it, and stays still for
 * people who prefer reduced motion.
 */
export function AgentDisplay({ className }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % AGENTS.length), STEP_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  const step = (by: number) => setIndex((i) => (i + by + AGENTS.length) % AGENTS.length);
  const agent = AGENTS[index];

  return (
    <div
      className={cn("panel flex items-stretch gap-1.5 rounded-lg bg-panel p-1.5", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <button type="button" aria-label="Previous agent" className={ARROW} onClick={() => step(-1)}>
        <ChevronLeft className="size-4" />
      </button>
      <div
        aria-live={paused ? "polite" : "off"}
        className="min-w-0 flex-1 rounded-md border border-panel-border px-3 py-2 font-mono"
      >
        <p key={agent.name} className="truncate text-xs uppercase tracking-wider text-panel-foreground animate-in fade-in duration-300 ease-in-out">
          <span className="text-panel-faint tabular-nums">
            {String(index + 1).padStart(2, "0")}/{String(AGENTS.length).padStart(2, "0")}
          </span>{" "}
          {agent.name}
        </p>
        {/* Room for two lines always, so the display keeps its height. */}
        <p className="mt-0.5 line-clamp-2 min-h-8 text-2xs text-panel-muted">{agent.does}</p>
      </div>
      <button type="button" aria-label="Next agent" className={ARROW} onClick={() => step(1)}>
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
