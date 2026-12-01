import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ExternalLink, Filter, Microscope, Search } from "lucide-react";
import { fapi } from "@/lib/api/server";
import { ButtonLink } from "@/components/button-link";
import { EmptyModule, PageHead } from "@/components/board";
import { StatusBadge, StatusLed } from "@/components/investigations/status-badge";
import type { InvestigationRow } from "@/lib/api/types";

export const metadata: Metadata = { title: "Investigations" };

const STATUS_FILTERS = ["all", "running", "completed", "failed"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

type SearchParams = { status?: string };

function parseStatus(raw: SearchParams): StatusFilter {
  return (STATUS_FILTERS as readonly string[]).includes(raw.status ?? "")
    ? (raw.status as StatusFilter)
    : "all";
}

export default async function InvestigationsListPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const raw = await searchParams;
  const status = parseStatus(raw);

  const all = (await fapi.recentInvestigations(50)) ?? [];
  const rows = status === "all" ? all : all.filter((r) => r.status === status);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHead icon={Microscope} label="Investigations" title="Your investigation history">
        <p>
          Every issue you&apos;ve sent through the multi-agent investigator,
          newest first. Pick one to see the full report or stream a run in
          progress live.
        </p>
      </PageHead>

      {/* Status filter: keys in a track */}
      <nav aria-label="Filter by status" className="keys mb-4 flex-wrap">
        {STATUS_FILTERS.map((s) => {
          const active = s === status;
          const count = s === "all" ? all.length : all.filter((r) => r.status === s).length;
          return (
            <Link
              key={s}
              href={s === "all" ? "/investigations" : `/investigations?status=${s}`}
              aria-current={active ? "page" : undefined}
              data-active={active || undefined}
              className="key shrink-0"
            >
              <span className="capitalize">{s}</span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">{count}</span>
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <EmptyState hasAny={all.length > 0} status={status} />
      ) : (
        <div className="module overflow-hidden">
          {rows.map((r) => (
            <InvestigationRowCard key={r.id} r={r} />
          ))}
        </div>
      )}
    </div>
  );
}

function InvestigationRowCard({ r }: { r: InvestigationRow }) {
  const title =
    r.repo && r.issue_number ? `${r.repo}#${r.issue_number}` : "(pending)";
  const when = r.completed_at ?? r.started_at;

  return (
    // Stretched-link pattern: the Link's ::after covers the row so the whole
    // thing is clickable; the GitHub external-link sits on z-10 so its click
    // wins — avoids invalid <a> inside <a> nesting.
    <div className="group relative flex items-center gap-4 border-b border-border px-5 py-4 transition-colors duration-200 ease-in-out last:border-0 hover:bg-accent/40">
      <StatusLed status={r.status} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <Link
            href={`/investigations/${r.id}`}
            className="truncate font-mono text-sm font-medium transition-colors duration-200 ease-in-out after:absolute after:inset-0 group-hover:text-brand"
          >
            {title}
          </Link>
          {r.issue_url && (
            <a
              href={r.issue_url}
              target="_blank"
              rel="noreferrer"
              className="relative z-10 text-muted-foreground transition-colors duration-200 ease-in-out hover:text-foreground"
              aria-label="Open issue on GitHub"
            >
              <ExternalLink className="size-3.5" />
            </a>
          )}
        </div>
        {when && (
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
            {new Date(when).toUTCString().replace(" GMT", "")}
          </p>
        )}
        {r.error && (
          <p className="mt-1 max-w-xl truncate text-xs text-destructive/90">
            {r.error}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {/* The light on the left already says it; the chip adds the word from sm up. */}
        <StatusBadge status={r.status} className="hidden sm:inline-flex" />
        <ArrowRight className="size-4 text-muted-foreground transition-transform duration-200 ease-in-out group-hover:translate-x-0.5 group-hover:text-brand" />
      </div>
    </div>
  );
}

function EmptyState({
  hasAny,
  status,
}: {
  hasAny: boolean;
  status: StatusFilter;
}) {
  if (hasAny && status !== "all") {
    return (
      <EmptyModule icon={Filter} title={`No ${status} investigations`}>
        Switch the filter above or go investigate an issue from your{" "}
        <Link href="/matches" className="underline underline-offset-2">
          matches
        </Link>
        .
      </EmptyModule>
    );
  }
  return (
    <EmptyModule
      icon={Search}
      title="No investigations yet"
      action={<ButtonLink href="/matches">Browse matches</ButtonLink>}
    >
      Pick a match and hit Investigate: four specialist agents will read the
      issue, map the repo, scan commit history, and synthesize an approach in
      about 15 seconds.
    </EmptyModule>
  );
}
