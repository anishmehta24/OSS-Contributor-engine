import Link from "next/link";
import { Search, Star } from "lucide-react";
import { fapi } from "@/lib/api/server";
import type { RankedMatch } from "@/lib/api/types";
import { ASIDE_LINK, ModuleHead } from "@/components/board";

const TOP_N = 4;

export async function MatchesPreviewCard() {
  // 409 from /matches means "no profile yet": render the empty state
  // rather than crashing.
  const response = await fapi.matches({ top: TOP_N, explain: false }).catch(() => null);
  const matches = response?.matches ?? [];

  return (
    <section className="module flex h-full flex-col p-6">
      <ModuleHead
        aside={
          <Link href="/matches" className={ASIDE_LINK}>
            View all →
          </Link>
        }
      >
        <Search /> Latest matches
      </ModuleHead>

      {matches.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col justify-center">
          <h2 className="display-caps text-2xl leading-none">No matches yet</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Once you have a profile and the issue pool is populated, your ranked
            matches show up here.
          </p>
        </div>
      ) : (
        <ol className="mt-4 divide-y divide-border">
          {matches.map((m, i) => (
            <MatchRow key={m.issue_id} m={m} rank={i + 1} />
          ))}
        </ol>
      )}
    </section>
  );
}

function MatchRow({ m, rank }: { m: RankedMatch; rank: number }) {
  return (
    <li className="flex items-center gap-4 py-3 last:pb-0">
      <span className="display-caps w-6 text-lg leading-none text-muted-foreground tabular-nums">
        {String(rank).padStart(2, "0")}
      </span>
      <div className="min-w-0 flex-1">
        <a
          href={m.html_url}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-xs text-muted-foreground transition-colors duration-200 ease-in-out hover:text-brand"
        >
          {m.repo_full_name}#{m.issue_number}
        </a>
        <p className="mt-0.5 truncate text-sm font-medium">{m.title}</p>
      </div>
      <span className="hidden shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums sm:flex">
        <Star className="size-3" />
        {m.stargazers_count >= 1000 ? `${(m.stargazers_count / 1000).toFixed(1)}k` : m.stargazers_count}
      </span>
      <span className="flex shrink-0 items-baseline gap-1">
        <span className="display-caps text-2xl leading-none text-brand tabular-nums">
          {Math.round(m.final_score * 100)}
        </span>
        <span className="font-mono text-3xs uppercase tracking-wider text-muted-foreground">fit</span>
      </span>
    </li>
  );
}
