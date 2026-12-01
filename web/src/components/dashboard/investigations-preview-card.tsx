import Link from "next/link";
import { Microscope } from "lucide-react";
import { fapi } from "@/lib/api/server";
import type { InvestigationRow } from "@/lib/api/types";
import { ASIDE_LINK, ModuleHead } from "@/components/board";
import { StatusLed } from "@/components/investigations/status-badge";

const TOP_N = 6;

export async function InvestigationsPreviewCard() {
  const rows = (await fapi.recentInvestigations(TOP_N).catch(() => null)) ?? [];

  return (
    <section className="module p-6">
      <ModuleHead
        aside={
          <Link href="/investigations" className={ASIDE_LINK}>
            View all →
          </Link>
        }
      >
        <Microscope /> Recent investigations
      </ModuleHead>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Pick a match and hit <span className="font-medium">Investigate</span>:
          four specialist agents read the issue, map the repo, scan history, and
          synthesize an approach.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {rows.map((r) => (
            <InvestigationRowItem key={r.id} r={r} />
          ))}
        </ul>
      )}
    </section>
  );
}

function InvestigationRowItem({ r }: { r: InvestigationRow }) {
  const title = r.repo && r.issue_number ? `${r.repo}#${r.issue_number}` : "(pending)";

  return (
    <li className="border-b border-border last:border-0 sm:[&:nth-last-child(2)]:border-0">
      <Link href={`/investigations/${r.id}`} className="group flex items-center gap-3 py-3">
        <StatusLed status={r.status} />
        <span className="min-w-0 flex-1 truncate font-mono text-sm transition-colors duration-200 ease-in-out group-hover:text-brand">
          {title}
        </span>
        <span className="shrink-0 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
          {r.status}
        </span>
      </Link>
    </li>
  );
}
