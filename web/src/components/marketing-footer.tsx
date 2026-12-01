import Link from "next/link";
import { AUTOPILOT_DOCS } from "@/lib/autopilot";
import { REPO_URL } from "@/lib/site";

const LINK_CLASS = "transition-colors hover:text-foreground";

/** One-line footer for public pages. */
export function MarketingFooter() {
  return (
    <footer className="border-t border-border px-4 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span className="eyebrow">© {new Date().getFullYear()} OSS Engine</span>
        <nav className="flex gap-6 text-sm text-muted-foreground">
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={LINK_CLASS}>
            GitHub
          </a>
          <a href={AUTOPILOT_DOCS} target="_blank" rel="noreferrer" className={LINK_CLASS}>
            Docs
          </a>
          <Link href="/signin" className={LINK_CLASS}>
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
