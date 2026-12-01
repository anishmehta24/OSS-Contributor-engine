import Link from "next/link";
import type { Metadata } from "next";
import { GitHubIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { Slot, Ticket } from "@/components/board";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign in" };

/** Sign in, printed on a ticket like the one the landing page hands out. */
export default function SignInPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100svh-7rem)] max-w-md flex-col items-center justify-center py-12">
      <div className="w-full">
        <Slot />
        <Ticket className="mx-auto -mt-2 w-11/12">
          <div className="flex flex-col items-center pb-6 text-center">
            <LogoMark className="size-12" />
            <p className="eyebrow mt-5 text-paper-muted">OSS Engine</p>
            <h1 className="mt-2 font-serif text-5xl leading-none font-normal tracking-normal">Sign in</h1>
            <p className="mt-3 text-sm text-balance text-paper-muted">
              Authorize once with your GitHub account. We only read your public
              profile and repos.
            </p>
            {/*
              Plain <a> (not next/link): we need a full browser navigation so
              the FastAPI Set-Cookie on the OAuth callback applies. App Router
              navigation would skip that for prefetched links.
            */}
            <Button
              render={<a href="/api/auth/login" />}
              nativeButton={false}
              size="lg"
              className="mt-6 w-full"
            >
              <GitHubIcon className="mr-2 size-4" />
              Continue with GitHub
            </Button>
            <p className="mt-4 border-t border-dashed border-paper-muted/40 pt-3 text-xs text-paper-muted">
              By signing in you agree to our{" "}
              <Link href="/" className="underline underline-offset-2">
                terms
              </Link>
              . No marketing emails, ever.
            </p>
          </div>
        </Ticket>
      </div>
      <Link
        href="/"
        className="mt-8 text-sm text-muted-foreground transition-colors duration-200 ease-in-out hover:text-foreground"
      >
        ← back to home
      </Link>
    </div>
  );
}
