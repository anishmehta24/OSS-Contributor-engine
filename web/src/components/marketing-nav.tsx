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

const LINK_CLASS =
  "text-sm text-muted-foreground transition-colors duration-200 ease-in-out hover:text-foreground";

/**
 * Top bar for public pages: logo, the links in a tab pressed into the top
 * edge (centred from md up), theme and sign in.
 */
export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="OSS Engine home" className="justify-self-start">
          <Logo />
        </Link>

        <nav className="recess hidden h-10 items-center gap-7 self-start rounded-b-xl px-7 md:flex">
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

        <div className="flex items-center gap-2 justify-self-end">
          <ThemeToggle />
          <ButtonLink href="/signin" size="md">
            Sign in
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
