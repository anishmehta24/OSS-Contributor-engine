import { Suspense } from "react";
import type { Metadata } from "next";
import { Rocket } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { ModuleHead, PageHead } from "@/components/board";
import { Skeleton } from "@/components/ui/skeleton";
import { DirectPilotForm } from "@/components/pilot/direct-pilot-form";
import { PilotPanel } from "@/components/investigations/pilot-panel";

export const metadata: Metadata = { title: "Direct Pilot" };

export default async function DirectPilotPage({
  searchParams,
}: {
  searchParams: Promise<{ inv?: string }>;
}) {
  const { inv } = await searchParams;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHead icon={Rocket} label="Direct Pilot" title="Point the pilot at any issue">
        <p>
          Skip hunting and investigating: paste a GitHub issue URL and the
          Autonomous Pilot clones the repo in a sandbox, writes a patch, runs
          the tests, and (after you review the diff) opens a PR. Best on a
          small, well-scoped issue.
        </p>
      </PageHead>

      {inv ? (
        <div className="flex flex-col gap-6">
          <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
            <PilotPanel investigationId={inv} />
          </Suspense>
          <div>
            <ButtonLink href="/direct-pilot" variant="outline" size="md">
              ← Start another
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="module flex flex-col gap-4 p-5">
          <ModuleHead off>
            <Rocket /> Issue
          </ModuleHead>
          <DirectPilotForm />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Accepts <code>https://github.com/owner/repo/issues/123</code>,{" "}
            <code>owner/repo/issues/123</code>, or <code>owner/repo#123</code>.
            No changes hit GitHub until you review the diff and click Push.
          </p>
        </div>
      )}
    </div>
  );
}
