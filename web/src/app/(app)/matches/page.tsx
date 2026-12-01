import { Suspense } from "react";
import type { Metadata } from "next";
import { GraduationCap, Search, SearchX, Sparkles } from "lucide-react";
import { fapi } from "@/lib/api/server";
import { ButtonLink } from "@/components/button-link";
import { EmptyModule, PageHead } from "@/components/board";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterBar, type Filters } from "@/components/matches/filter-bar";
import { MatchCard } from "@/components/matches/match-card";
import { ModeToggle } from "@/components/matches/mode-toggle";

export const metadata: Metadata = { title: "Matches" };

type SearchParams = {
  mode?: string;
  difficulty?: string;
  top?: string;
  explain?: string;
};

function parseFilters(raw: SearchParams): {
  mode: "general" | "gsoc";
  filters: Filters;
} {
  const mode = raw.mode === "gsoc" ? "gsoc" : "general";
  const difficulty = (
    ["any", "easy", "medium", "hard"] as const
  ).includes(raw.difficulty as Filters["difficulty"])
    ? (raw.difficulty as Filters["difficulty"])
    : "any";
  const top = Math.max(1, Math.min(50, Number(raw.top) || 10));
  const explain = raw.explain !== "false"; // default true
  return { mode, filters: { difficulty, top, explain } };
}

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const raw = await searchParams;
  const { mode, filters } = parseFilters(raw);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHead icon={Search} label="Matches" title="Ranked by skill fit and repo health">
        <p>
          We pull from the issue pool the Hunter has populated, embed your
          profile against each one, and rank by skill match, repo health,
          freshness, difficulty fit, and impact.
        </p>
      </PageHead>

      {/* Controls */}
      <div className="module mb-6 flex flex-col gap-4 p-4">
        <ModeToggle current={mode} />
        <FilterBar filters={filters} />
        {mode === "gsoc" && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <GraduationCap className="size-3.5 text-brand" />
            Filtered to orgs that have shipped GSoC projects in the last 3
            years.
          </p>
        )}
      </div>

      {/* Results — Suspense + a key so filter changes don't trigger
          old-data flash. Each key change suspends and re-fetches. */}
      <Suspense
        key={`${mode}:${filters.difficulty}:${filters.top}:${filters.explain}`}
        fallback={<MatchListSkeleton count={Math.min(filters.top, 5)} />}
      >
        <MatchList mode={mode} filters={filters} />
      </Suspense>
    </div>
  );
}

async function MatchList({
  mode,
  filters,
}: {
  mode: "general" | "gsoc";
  filters: Filters;
}) {
  const response = await fapi
    .matches({
      mode,
      top: filters.top,
      difficulty: filters.difficulty,
      explain: filters.explain,
    })
    .catch(() => null);

  if (response === null) {
    return <NoProfileEmpty />;
  }

  const matches = response.matches;
  if (matches.length === 0) {
    return <NoMatchesEmpty mode={mode} />;
  }

  return (
    <div className="space-y-4">
      {matches.map((m, i) => (
        <MatchCard key={m.issue_id} match={m} rank={i + 1} />
      ))}
    </div>
  );
}

function MatchListSkeleton({ count }: { count: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="module flex gap-5 p-5">
          <Skeleton className="hidden h-24 w-20 shrink-0 sm:block" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex justify-between">
              <Skeleton className="h-6 w-72" />
              <Skeleton className="h-8 w-28" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function NoProfileEmpty() {
  return (
    <EmptyModule
      icon={Sparkles}
      title="No profile yet"
      action={<ButtonLink href="/profile">Get profiled</ButtonLink>}
    >
      Matches need a profile so we know what to rank against. Start there:
      it takes 30-90 seconds.
    </EmptyModule>
  );
}

function NoMatchesEmpty({ mode }: { mode: "general" | "gsoc" }) {
  return (
    <EmptyModule icon={SearchX} title="No matches yet">
      <p>
        {mode === "gsoc"
          ? "The issue pool doesn't include anything from GSoC-listed orgs in your languages yet."
          : "The issue pool hasn't been populated for your skill set yet."}{" "}
        An admin needs to run the Issue Hunter to backfill the pool
        {mode === "gsoc" ? " for GSoC orgs" : ""}:
      </p>
      <pre className="panel mt-4 overflow-x-auto rounded-md bg-panel px-3 py-2 text-left font-mono text-xs text-panel-foreground">
        {mode === "gsoc" ? 'POST /admin/hunt  {"mode":"gsoc"}' : 'POST /admin/hunt  {"mode":"general"}'}
      </pre>
    </EmptyModule>
  );
}
