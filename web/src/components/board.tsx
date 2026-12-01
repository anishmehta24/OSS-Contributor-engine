import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * The pieces of the "signal board" look: raised modules with a dark label
 * plate and a status light, recessed slots and key tracks, printed tickets,
 * dark readouts. The styles are the .module, .plate, .led, .recess, .keys,
 * .ticket and .panel classes in globals.css.
 */

/** What a light says: working (signal orange), good, needs a look, broken, or nothing. */
export type Tone = "signal" | "success" | "warning" | "danger" | "off";

const TONE: Record<Tone, string> = {
  signal: "",
  success: "[--led:var(--success)]",
  warning: "[--led:var(--warning)]",
  danger: "[--led:var(--destructive)]",
  off: "led-off",
};

/** A status light. `off` is shorthand for tone "off"; `pulse` blinks it while work runs. */
export function Led({
  tone = "signal",
  off = false,
  pulse = false,
  className,
}: {
  tone?: Tone;
  off?: boolean;
  pulse?: boolean;
  className?: string;
}) {
  const t = off ? "off" : tone;
  return (
    <span
      aria-hidden="true"
      className={cn("led", TONE[t], pulse && t !== "off" && "led-pulse", className)}
    />
  );
}

const PLATE = "plate px-2 py-1.5 font-mono text-2xs uppercase tracking-wider [&_svg]:size-3.5";

/**
 * The top row of a module: a dark plate on the left and, on the right, a
 * light or, given `aside`, a small action such as a "View all" link.
 */
export function ModuleHead({
  children,
  off = false,
  tone,
  pulse,
  aside,
  className,
}: {
  /** The plate's contents: an icon or two, or a short mono label. */
  children: React.ReactNode;
  off?: boolean;
  tone?: Tone;
  pulse?: boolean;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <span className={PLATE}>{children}</span>
      {aside ?? <Led off={off} tone={tone} pulse={pulse} />}
    </div>
  );
}

/** A small link for a module's top right corner. */
export const ASIDE_LINK =
  "font-mono text-2xs uppercase tracking-wider text-muted-foreground transition-colors duration-200 ease-in-out hover:text-brand";

/** A slot pressed into the board, with a dark slit: tickets come out of it. */
export function Slot({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("recess relative z-10 flex h-4 items-center rounded-full px-2.5", className)}>
      <span className="h-1 w-full rounded-full bg-plate" />
    </div>
  );
}

/**
 * A printed ticket with a torn bottom edge. Place it right under a <Slot>
 * with a small negative top margin so it looks fed out of the slot.
 */
export function Ticket({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("drop-shadow-ticket", className)}>
      <div className="ticket px-5 pt-6">{children}</div>
    </div>
  );
}

/**
 * The heading strip that opens a section: a plate with its number, the
 * name in condensed caps, a trace running to a light.
 */
export function SectionHead({
  index,
  label,
  as: Tag = "h2",
  tone,
  className,
}: {
  index: string;
  label: string;
  as?: "h2" | "h3";
  tone?: Tone;
  className?: string;
}) {
  const sub = Tag === "h3";
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span aria-hidden="true" className="plate px-2 py-1 font-mono text-2xs tabular-nums">
        {index}
      </span>
      <Tag className={cn("display-caps", sub ? "text-lg" : "text-2xl")}>{label}</Tag>
      <span aria-hidden="true" className="h-px flex-1 bg-trace" />
      <Led off={sub && !tone} tone={tone} />
    </div>
  );
}

/**
 * The header of an app page: a plate naming the page, a trace to a light,
 * then the title in condensed caps with its description and any actions.
 */
export function PageHead({
  icon: Icon,
  label,
  title,
  titleClassName,
  tone,
  pulse,
  actions,
  children,
  className,
}: {
  icon: LucideIcon;
  label: string;
  title: React.ReactNode;
  titleClassName?: string;
  tone?: Tone;
  pulse?: boolean;
  /** Buttons for the page, on the right from `sm` up. */
  actions?: React.ReactNode;
  /** The description, and any meta line under it. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-8", className)}>
      <div className="flex items-center gap-3">
        <span className={PLATE}>
          <Icon aria-hidden="true" />
          {label}
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-trace" />
        <Led tone={tone} pulse={pulse} />
      </div>
      <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className={cn("display-caps text-4xl leading-none text-balance sm:text-5xl", titleClassName)}>
            {title}
          </h1>
          {children && <div className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{children}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** The dark display strip: a few numbers, read like the engine's screen. */
export function Readout({
  items,
  className,
}: {
  items: { label: string; value: string; accent?: boolean }[];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "panel grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-panel-border bg-panel-border sm:grid-cols-4",
        className,
      )}
    >
      {items.map(({ label, value, accent }) => (
        <div key={label} className="bg-panel px-5 py-4">
          <dt className="font-mono text-2xs uppercase tracking-wider text-panel-faint">{label}</dt>
          <dd
            className={cn(
              "display-caps mt-2 text-3xl leading-none tabular-nums",
              accent ? "text-brand" : "text-panel-foreground",
            )}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A level meter of lit segments, for a value from 0 to 1. */
export function Meter({ value, segments = 10, className }: { value: number; segments?: number; className?: string }) {
  const lit = Math.round(Math.max(0, Math.min(1, value)) * segments);
  return (
    <span aria-hidden="true" className={cn("flex gap-0.5", className)}>
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={cn("h-2 flex-1 rounded-xs", i < lit ? "bg-signal" : "bg-trace")} />
      ))}
    </span>
  );
}

/** A module for "nothing here yet": a plate with an icon, a caps title, a line, one action. */
export function EmptyModule({
  icon: Icon,
  title,
  as: Tag = "h2",
  children,
  action,
  className,
}: {
  icon: LucideIcon;
  title: React.ReactNode;
  as?: "h1" | "h2";
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("module flex flex-col items-center px-6 py-12 text-center", className)}>
      <span className="plate p-2 [&_svg]:size-5">
        <Icon aria-hidden="true" />
      </span>
      <Tag className="display-caps mt-5 text-3xl leading-none text-balance">{title}</Tag>
      {children && <div className="mt-3 max-w-md text-balance leading-relaxed text-muted-foreground">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
