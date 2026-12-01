import { Meter } from "@/components/board";

const COMPONENTS = [
  { key: "skill_match", label: "Skill" },
  { key: "repo_health", label: "Health" },
  { key: "freshness", label: "Fresh" },
  { key: "difficulty_match", label: "Diff" },
  { key: "impact", label: "Impact" },
] as const;

type Match = {
  skill_match: number;
  repo_health: number;
  freshness: number;
  difficulty_match: number;
  impact: number;
};

/**
 * The five score components as level meters, values 0-1. The lit
 * segments are the signal; the number sits beside the label.
 */
export function ScoreBars({ match }: { match: Match }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-5 sm:gap-x-3">
      {COMPONENTS.map(({ key, label }) => {
        const value = Math.max(0, Math.min(1, match[key] ?? 0));
        return (
          <div key={key} className="space-y-1">
            <dt className="flex items-center justify-between font-mono text-3xs uppercase tracking-wider text-muted-foreground">
              <span>{label}</span>
              <span className="tabular-nums">{Math.round(value * 100)}</span>
            </dt>
            <dd>
              <Meter value={value} />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
