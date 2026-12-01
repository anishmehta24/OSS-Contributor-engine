import { cn } from "@/lib/utils";

/**
 * The OSS Engine mark: a merge glyph (two branches meeting) on a violet
 * tile. The same drawing is the favicon (src/app/icon.svg), so the tab and
 * the nav match. The tile is CSS so several marks on one page don't fight
 * over SVG gradient ids.
 */
export function LogoGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7 19.5V7.5a8.5 8.5 0 0 0 8.5 8.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="6" r="2.9" fill="currentColor" />
      <circle cx="17.5" cy="16" r="2.9" fill="currentColor" />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-[28%] text-white",
        "bg-[linear-gradient(140deg,oklch(0.74_0.15_295)_0%,oklch(0.57_0.23_290)_55%,oklch(0.5_0.22_275)_100%)]",
        "shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_4px_14px_-4px_oklch(0.55_0.22_290/0.6)]",
        className,
      )}
    >
      <LogoGlyph className="size-[62%]" />
    </span>
  );
}

/** Mark + wordmark, for navs and the footer. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em]",
        className,
      )}
    >
      <LogoMark />
      OSS Engine
    </span>
  );
}
