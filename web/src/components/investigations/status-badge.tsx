import type { InvestigationRow } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Led, type Tone } from "@/components/board";

type Status = InvestigationRow["status"];

/** The light for each status: running pulses orange, done is green, failed red. */
export const STATUS_TONE: Record<Status, Tone> = {
  queued: "off",
  running: "signal",
  completed: "success",
  failed: "danger",
};

/** A status light, the same one the chip and the list rows use. */
export function StatusLed({ status, className }: { status: Status; className?: string }) {
  return <Led tone={STATUS_TONE[status] ?? "off"} pulse={status === "running"} className={className} />;
}

/** A small chip: the status light and its name. */
export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-2 rounded-sm border border-border bg-card px-2 font-mono text-2xs uppercase tracking-wider text-muted-foreground",
        className,
      )}
    >
      <StatusLed status={status} className="size-1.5" />
      {status}
    </span>
  );
}
