import Link from "next/link";
import { GitHubIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { PillLink } from "@/components/pill-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { REPO_URL } from "@/lib/site";

const LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/claude-code", label: "Claude Code" },
];

/** Floating, blurred top bar for public pages. */
export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl border border-border bg-background/70 pr-2 pl-4 shadow-bar backdrop-blur-xl supports-[backdrop-filter]:bg-background/55">
        <Link href="/" aria-label="OSS Engine home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
            >
              {label}
            </Link>
          ))}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <GitHubIcon className="size-3.5" />
            GitHub
          </a>
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link
            href="/signin"
            className="hidden rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            Sign in
          </Link>
          <PillLink href="/signin" size="md">
            Get started
          </PillLink>
        </div>
      </div>
    </header>
  );
}
