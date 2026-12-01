import Link from "next/link";
import type { Me } from "@/lib/api/types";
import { GitHubIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { MobileNav } from "@/components/mobile-nav";
import { REPO_URL } from "@/lib/site";

/**
 * Top navigation for authenticated pages.
 *
 * Server component: the user data is fetched in the parent layout and
 * passed in. The interactive bits (active key, dropdown, sheet) live in
 * client child components. Below lg the sections move into the sheet.
 */
export function AppNav({ me }: { me: Me }) {
  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/dashboard" aria-label="OSS Engine dashboard" className="justify-self-start">
          <Logo />
        </Link>

        {/* The sections, in a track pressed into the top edge. */}
        <nav aria-label="Sections" className="hidden self-start lg:block">
          <NavLinks className="rounded-t-none rounded-b-xl px-1.5 pt-1 pb-1.5" />
        </nav>

        <div className="flex items-center gap-1 justify-self-end">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            title="View source on GitHub"
            className="hidden size-9 place-items-center rounded-md text-muted-foreground transition-colors duration-200 ease-in-out hover:text-foreground sm:grid"
          >
            <GitHubIcon className="size-4.5" />
          </a>
          <ThemeToggle />
          <div className="hidden lg:block">
            <UserMenu me={me} />
          </div>
          <div className="lg:hidden">
            <MobileNav me={me} />
          </div>
        </div>
      </div>
    </header>
  );
}
