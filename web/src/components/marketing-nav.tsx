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

/**
 * Top bar for public pages: logo and a two-line mono tag, a few links, sign
 * in. Its content lines up with the content inside the page frame.
 */
export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background px-4 sm:px-6">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="OSS Engine home">
            <Logo />
          </Link>
          <p className="hidden border-l border-border pl-4 lg:block">
            <span className="eyebrow block text-foreground">Issue finder</span>
            <span className="eyebrow block">For open-source contributors</span>
          </p>
        </div>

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
            <ButtonLink href="/signin" size="md">
              Sign in
            </ButtonLink>
          </div>
        </div>
      </div>
    </header>
  );
}
