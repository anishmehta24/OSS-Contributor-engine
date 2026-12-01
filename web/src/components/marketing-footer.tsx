import Link from "next/link";
import { AUTOPILOT_DOCS } from "@/lib/autopilot";
import { REPO_URL } from "@/lib/site";

const LINK_CLASS = "transition-colors hover:text-foreground";

/** One-line footer for public pages. */
export function MarketingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} OSS Engine</span>
        <nav className="flex gap-6">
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
