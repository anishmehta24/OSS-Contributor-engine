import { cn } from "@/lib/utils";

/**
 * An always-dark surface for terminals, logs and code. The `panel` class
 * switches status colors (success, diff-add, ...) to their dark-background
 * values, so they read in light mode too.
 */
export function Panel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "panel overflow-hidden rounded-xl border border-panel-border bg-panel font-mono text-panel-muted",
        className,
      )}
      {...props}
    />
  );
}

/** A panel's top bar: window dots and a title, or any controls. */
export function PanelBar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center gap-2 border-b border-panel-border px-4 py-2.5", className)}
      {...props}
    />
  );
}

/** Three window-control dots. Their color is the text color: set it with `text-*`. */
export function WindowDots({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("flex gap-2", className)}>
      <span className="size-2.5 rounded-full bg-current" />
      <span className="size-2.5 rounded-full bg-current" />
      <span className="size-2.5 rounded-full bg-current" />
    </span>
  );
}
