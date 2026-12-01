import { ExternalLink, Star } from "lucide-react";
import type { RankedMatch } from "@/lib/api/types";
import { Led, type Tone } from "@/components/board";
import { Badge } from "@/components/ui/badge";
import { ScoreBars } from "@/components/matches/score-bars";
import { InvestigateButton } from "@/components/matches/investigate-button";

/** Easy is green, medium amber, hard red: the same lights as everywhere else. */
const DIFFICULTY_TONE: Record<string, Tone> = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

function formatStars(n: number): string {
  if (n >= 10_000) return `${(n / 1000).toFixed(0)}k`;
  if (n >= 1_000) return `${(n / 1000).toFixed(1)}k`;
  return n.toLocaleString();
}

export function MatchCard({ match, rank }: { match: RankedMatch; rank: number }) {
  const fit = Math.round(match.final_score * 100);

  return (
    <article className="module flex flex-col gap-5 p-5 sm:flex-row">
      {/* The fit score on a small dark display, rank above it. */}
      <div className="panel flex shrink-0 items-center justify-between rounded-lg bg-panel px-4 py-3 sm:w-20 sm:flex-col sm:justify-center sm:gap-1.5 sm:px-0">
        <span className="font-mono text-3xs uppercase tracking-wider text-panel-faint">
          #{String(rank).padStart(2, "0")}
        </span>
        <span className="flex items-baseline gap-1.5 sm:flex-col sm:items-center sm:gap-1">
          <span className="display-caps text-4xl leading-none text-brand tabular-nums">{fit}</span>
          <span className="font-mono text-3xs uppercase tracking-wider text-panel-faint">fit</span>
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <a
              href={match.html_url}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex max-w-full items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors duration-200 ease-in-out hover:text-brand"
            >
              <span className="truncate">{match.repo_full_name}</span>
              <span>#{match.issue_number}</span>
              <span className="inline-flex items-center gap-0.5">
                <Star className="size-3" />
                {formatStars(match.stargazers_count)}
              </span>
              <ExternalLink className="size-3 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100" />
            </a>
            <h3 className="mt-1.5 text-lg leading-snug font-medium">{match.title}</h3>
          </div>
          {match.difficulty && (
            <span className="inline-flex h-6 shrink-0 items-center gap-2 rounded-sm border border-border px-2 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
              <Led tone={DIFFICULTY_TONE[match.difficulty] ?? "off"} className="size-1.5" />
              {match.difficulty}
            </span>
          )}
        </div>

        {match.why_it_fits && (
          <blockquote className="mt-3 border-l-2 border-signal/50 pl-3 text-sm leading-relaxed text-muted-foreground">
            {match.why_it_fits}
          </blockquote>
        )}

        <div className="mt-5">
          <ScoreBars match={match} />
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex min-w-0 flex-wrap gap-1">
            {match.labels.slice(0, 4).map((l) => (
              <Badge key={l} variant="secondary" className="font-mono text-2xs font-normal">
                {l}
              </Badge>
            ))}
          </div>
          <InvestigateButton repo={match.repo_full_name} issueNumber={match.issue_number} />
        </div>
      </div>
    </article>
  );
}
