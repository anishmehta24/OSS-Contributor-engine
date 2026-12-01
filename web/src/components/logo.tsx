import { cn } from "@/lib/utils";

/**
 * The OSS Engine mark: a merge glyph (two branches meeting) on a charcoal
 * tile, its end node lit orange like the board's LEDs. The same drawing is the favicon (src/app/icon.svg), so the tab and
 * the nav match. The tile is the .logo-tile class in globals.css, so its
 * colors live with the other tokens and several marks on one page don't
 * fight over SVG gradient ids.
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
      <circle cx="17.5" cy="16" r="3.1" className="fill-logo-node" />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "logo-tile grid size-7 shrink-0 place-items-center",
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
        "flex items-center gap-2 text-base font-semibold tracking-tight",
        className,
      )}
    >
      <LogoMark />
      OSS Engine
    </span>
  );
}
