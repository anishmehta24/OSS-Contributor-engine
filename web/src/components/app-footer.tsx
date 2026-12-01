import { fapi } from "@/lib/api/server";
import { Led } from "@/components/board";

/**
 * Bottom-of-page status bar: a light for the API, the version on a plate,
 * calls and spend. Pulled server-side, so it reflects the current state
 * without client-side refetches.
 */
export async function AppFooter() {
  const [health, cost] = await Promise.all([
    fapi.health().catch(() => null),
    fapi.globalCost().catch(() => null),
  ]);

  const apiOk = health?.status === "ok";
  const version = health?.version ?? "?";

  return (
    <footer className="mt-auto">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-2 border-t border-border py-4 font-mono text-2xs uppercase tracking-wider text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2.5">
            <Led tone={apiOk ? "success" : "off"} />
            <span>API {apiOk ? "ok" : "unreachable"}</span>
            <span className="plate px-1.5 py-0.5 normal-case tracking-normal">v{version}</span>
          </div>
          {cost && (
            <div className="flex items-center gap-3 tabular-nums">
              <span>{cost.total_calls.toLocaleString()} calls</span>
              <span aria-hidden="true" className="h-3 w-px bg-trace" />
              <span>${cost.total_cost_usd.toFixed(4)}</span>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
