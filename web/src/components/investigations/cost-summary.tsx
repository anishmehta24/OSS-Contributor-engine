import { Coins } from "lucide-react";
import { fapi } from "@/lib/api/server";
import { ModuleHead, Readout } from "@/components/board";

/** What a run cost: totals on the dark readout, then one row per agent. */
export async function InvestigationCostCard({ id }: { id: string }) {
  const cost = await fapi.investigationCost(id).catch(() => null);
  if (!cost) {
    return null;
  }

  return (
    <div className="module p-5">
      <ModuleHead off>
        <Coins /> Cost
      </ModuleHead>
      <p className="mt-3 text-sm text-muted-foreground">
        Token and latency rollup across every agent and LLM call in this run.
      </p>

      <Readout
        className="mt-4"
        items={[
          { label: "LLM calls", value: cost.total_calls.toLocaleString() },
          { label: "Tokens in", value: cost.total_tokens_in.toLocaleString() },
          { label: "Tokens out", value: cost.total_tokens_out.toLocaleString() },
          { label: "Cost (USD)", value: `$${cost.total_cost_usd.toFixed(4)}`, accent: true },
        ]}
      />

      {cost.per_agent.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-xs">
            <thead className="recess">
              <tr className="text-left font-mono text-2xs uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2 font-medium">Agent</th>
                <th className="px-3 py-2 text-right font-medium">Calls</th>
                <th className="px-3 py-2 text-right font-medium">In</th>
                <th className="px-3 py-2 text-right font-medium">Out</th>
                <th className="px-3 py-2 text-right font-medium">USD</th>
                <th className="px-3 py-2 text-right font-medium">ms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono tabular-nums">
              {cost.per_agent.map((a) => (
                <tr key={a.agent_name}>
                  <td className="px-3 py-1.5 font-sans">{a.agent_name}</td>
                  <td className="px-3 py-1.5 text-right">{a.calls}</td>
                  <td className="px-3 py-1.5 text-right">{a.tokens_in.toLocaleString()}</td>
                  <td className="px-3 py-1.5 text-right">{a.tokens_out.toLocaleString()}</td>
                  <td className="px-3 py-1.5 text-right">${a.cost_usd.toFixed(4)}</td>
                  <td className="px-3 py-1.5 text-right text-muted-foreground">{a.latency_ms.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
