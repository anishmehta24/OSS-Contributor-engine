"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { EmptyModule } from "@/components/board";
import { Button } from "@/components/ui/button";

/**
 * Root error boundary. Catches any uncaught error thrown during render,
 * data fetching, or event handlers in client components beneath it.
 *
 * Must be a Client Component per Next.js convention — the reset callback
 * is interactive and the digest is only available client-side.
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    // Surface to the browser console for dev; production should pipe through
    // a real error sink (Sentry etc.) once one exists.
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <EmptyModule
        as="h1"
        icon={AlertTriangle}
        title="Something broke"
        className="w-full max-w-lg"
        action={
          <Button onClick={reset}>
            <RotateCcw className="mr-2 size-4" />
            Try again
          </Button>
        }
      >
        <p>The page hit an unexpected error. Try again, or head back to the dashboard.</p>
        {error.message && (
          <pre className="panel mt-4 max-h-48 overflow-auto rounded-md bg-panel px-3 py-2 text-left font-mono text-xs whitespace-pre-wrap text-panel-foreground">
            {error.message.slice(0, 500)}
          </pre>
        )}
        {error.digest && <p className="mt-3 font-mono text-xs">digest: {error.digest}</p>}
      </EmptyModule>
    </div>
  );
}
