"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Led } from "@/components/board";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/matches", label: "Matches" },
  { href: "/investigations", label: "Investigations" },
  { href: "/direct-pilot", label: "Direct Pilot" },
  { href: "/claude-code", label: "Claude Code" },
];

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The sections as keys in a recessed track. The current one is raised and
 * lit. Client-side because it needs `usePathname()`.
 */
export function NavLinks({ className }: { className?: string }) {
  const isActive = useActive();
  return (
    <ul className={cn("keys", className)}>
      {LINKS.map(({ href, label }) => {
        const active = isActive(href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              data-active={active || undefined}
              className="key px-3 py-1"
            >
              {active && <Led className="size-1.5" />}
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Same keys, stacked: used inside the mobile Sheet. */
export function NavLinksVertical({ onNavigate }: { onNavigate?: () => void }) {
  const isActive = useActive();
  return (
    <ul className="keys flex w-full flex-col items-stretch">
      {LINKS.map(({ href, label }) => {
        const active = isActive(href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              data-active={active || undefined}
              className="key flex justify-between py-2 text-base"
            >
              {label}
              {active && <Led className="size-1.5" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
