import { cn } from "@/lib/utils";

/*
 * The pieces of the "signal board" look: raised modules with a dark label
 * plate and a status light, recessed slots, printed tickets. The styles are
 * the .module, .plate, .led, .recess and .ticket classes in globals.css.
 */

/** A status light: lit (signal orange) or off. */
export function Led({ off = false, className }: { off?: boolean; className?: string }) {
  return <span aria-hidden="true" className={cn("led", off && "led-off", className)} />;
}

/** The top row of a module: a dark plate on the left, a light on the right. */
export function ModuleHead({
  children,
  off = false,
  className,
}: {
  /** The plate's contents: an icon or two, or a short mono label. */
  children: React.ReactNode;
  off?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <span className="plate px-2 py-1.5 font-mono text-2xs uppercase tracking-wider [&_svg]:size-3.5">
        {children}
      </span>
      <Led off={off} className="mt-1" />
    </div>
  );
}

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
 * The heading strip that opens a landing-page section: a plate with its
 * number, the name in condensed caps, a trace running to a light.
 */
export function SectionHead({
  index,
  label,
  as: Tag = "h2",
  className,
}: {
  index: string;
  label: string;
  as?: "h2" | "h3";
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
      <Led off={sub} />
    </div>
  );
}
