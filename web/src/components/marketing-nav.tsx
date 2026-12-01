import Link from "next/link";
import { ButtonLink } from "@/components/button-link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { REPO_URL } from "@/lib/site";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/claude-code", label: "Claude Code" },
  { href: REPO_URL, label: "GitHub", external: true },
];

const LINK_CLASS = "text-sm text-muted-foreground transition-colors hover:text-foreground";

/** Top bar for public pages: logo, a few links, sign in. */
export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <Link href="/" aria-label="OSS Engine home">
          <Logo />
        </Link>

        <div className="flex items-center gap-6">
          <nav className="hidden items-center gap-6 md:flex">
            {LINKS.map(({ href, label, external }) =>
              external ? (
                <a key={href} href={href} target="_blank" rel="noreferrer" className={LINK_CLASS}>
                  {label}
                </a>
              ) : (
                <Link key={href} href={href} className={LINK_CLASS}>
                  {label}
                </Link>
              ),
            )}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ButtonLink href="/signin" variant="outline" size="md">
              Sign in
            </ButtonLink>
          </div>
        </div>
      </div>
    </header>
  );
}
