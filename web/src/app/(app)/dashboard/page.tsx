import { Suspense } from "react";
import { LayoutDashboard } from "lucide-react";
import { fapi } from "@/lib/api/server";
import { PageHead, Readout } from "@/components/board";
import { InvestigationsPreviewCard } from "@/components/dashboard/investigations-preview-card";
import { MatchesPreviewCard } from "@/components/dashboard/matches-preview-card";
import { ProfileCard } from "@/components/dashboard/profile-card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const me = await fapi.me();
  const greetName = me?.name?.trim().split(" ")[0] || me?.github_login || "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHead icon={LayoutDashboard} label="Dashboard" title={`Hi, ${greetName}.`}>
        <p>A quick look at where things stand.</p>
      </PageHead>

      {/* The engine's display: the numbers that matter. */}
      <Suspense fallback={<ReadoutSkeleton />}>
        <QuickStats />
      </Suspense>

      {/* Profile (1) + latest matches (2), then investigations full-width */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Suspense fallback={<ModuleSkeleton />}>
            <ProfileCard />
          </Suspense>
        </div>
        <div className="lg:col-span-2">
          <Suspense fallback={<ModuleSkeleton tall />}>
            <MatchesPreviewCard />
          </Suspense>
        </div>
        <div className="lg:col-span-3">
          <Suspense fallback={<ModuleSkeleton />}>
            <InvestigationsPreviewCard />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function QuickStats() {
  const [stats, cost] = await Promise.all([
    fapi.dbStats().catch(() => null),
    fapi.globalCost().catch(() => null),
  ]);
  return (
    <Readout
      items={[
        { label: "Issues in pool", value: (stats?.issues ?? 0).toLocaleString() },
        { label: "Investigations", value: (stats?.investigations ?? 0).toLocaleString() },
        { label: "LLM calls", value: (cost?.total_calls ?? 0).toLocaleString() },
        { label: "Spent", value: `$${(cost?.total_cost_usd ?? 0).toFixed(2)}`, accent: true },
      ]}
    />
  );
}

function ReadoutSkeleton() {
  return (
    <div className="panel grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-panel-border bg-panel-border sm:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-3 bg-panel px-5 py-4">
          <Skeleton className="h-3 w-20 bg-panel-subtle" />
          <Skeleton className="h-7 w-16 bg-panel-subtle" />
        </div>
      ))}
    </div>
  );
}

function ModuleSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="module space-y-4 p-6">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-7 w-40" />
      <div className="space-y-2 pt-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        {tall && (
          <>
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </>
        )}
      </div>
    </div>
  );
}
