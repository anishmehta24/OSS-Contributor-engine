import Link from "next/link";
import type { Metadata } from "next";
import { GitHubIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 -top-24" />
      <div aria-hidden className="bg-glow pointer-events-none absolute inset-x-0 -top-32 h-[560px]" />
    <div className="relative mx-auto flex min-h-[calc(100vh-7rem)] max-w-md flex-col items-center justify-center px-6 py-12">
      <Card className="surface w-full shadow-[0_40px_100px_-40px_rgb(0_0_0/0.6)]">
        <CardHeader className="space-y-3 text-center">
          <LogoMark className="mx-auto size-12" />
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Sign in to OSS Engine
          </CardTitle>
          <CardDescription className="text-balance">
            Authorize once with your GitHub account. We only read your public
            profile and repos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/*
            Plain <a> (not next/link) — we need a full browser navigation so
            the FastAPI Set-Cookie on the OAuth callback applies. App Router
            navigation would skip that for prefetched links.
          */}
          <Button
            render={<a href="/api/auth/login" />}
            nativeButton={false}
            size="lg"
            className="w-full"
          >
            <GitHubIcon className="mr-2 h-4 w-4" />
            Continue with GitHub
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            By signing in you agree to our{" "}
            <Link href="/" className="underline underline-offset-2">
              terms
            </Link>
            . No marketing emails, ever.
          </p>
        </CardContent>
      </Card>
      <Link
        href="/"
        className="mt-6 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        ← back to home
      </Link>
    </div>
    </div>
  );
}
