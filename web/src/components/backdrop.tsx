import { cn } from "@/lib/utils";

/**
 * Decorative background: a faint grid and a violet glow from above. Goes
 * first inside a `relative overflow-hidden` parent; the content after it
 * needs `relative` to sit on top.
 *
 * - `hero`: grid plus a tall glow that starts above the fold.
 * - `section`: a shorter glow along the section's top edge.
 */
export function Backdrop({
  variant = "section",
  className,
}: {
  variant?: "hero" | "section";
  className?: string;
}) {
  return (
    <>
      {variant === "hero" && (
        <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 -top-24" />
      )}
      <div
        aria-hidden
        className={cn(
          "bg-glow pointer-events-none absolute inset-x-0",
          variant === "hero" ? "-top-40 h-180" : "top-0 h-140",
          className,
        )}
      />
    </>
  );
}
