import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft, ExternalLink, Microscope, SearchX } from "lucide-react";
import { fapi } from "@/lib/api/server";
import { ButtonLink } from "@/components/button-link";
import { EmptyModule, ModuleHead, PageHead, SectionHead, Slot, Ticket } from "@/components/board";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_TONE, StatusBadge } from "@/components/investigations/status-badge";
import { LiveStream } from "@/components/investigations/live-stream";
import { ReportMarkdown } from "@/components/investigations/report-markdown";
import { InvestigationCostCard } from "@/components/investigations/cost-summary";
import { PilotPanel } from "@/components/investigations/pilot-panel";
import { PitchDrafter } from "@/components/investigations/pitch-drafter";

export const metadata: Metadata = { title: "Investigation" };

// Declared above the page component because Turbopack's RSC compiler
// doesn't reliably honor hoisting for function decls referenced from JSX
// children: keeping it in textual order before the reference avoids a
// "PilotPanelSkeleton is not defined" at runtime.
function PilotPanelSkeleton() {
  return (
    <div className="module space-y-3 p-5">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="mt-2 h-9 w-40" />
    </div>
  );
}

export default async function InvestigationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const inv = await fapi.investigation(id);

  // 404 from FastAPI (other user's investigation, or genuinely missing).
  if (!inv) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <EmptyModule
          as="h1"
          icon={SearchX}
          title="Investigation not found"
          action={
            <ButtonLink href="/investigations" variant="outline" size="md">
              Back to all investigations
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const heading = inv.repo && inv.issue_number ? `${inv.repo}#${inv.issue_number}` : "(pending)";
  const startTime = inv.started_at ?? null;
  const endTime = inv.completed_at ?? null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/investigations"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 ease-in-out hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        All investigations
      </Link>

      <PageHead
        icon={Microscope}
        label="Investigation"
        title={heading}
        titleClassName="break-all text-3xl sm:text-4xl"
        tone={STATUS_TONE[inv.status]}
        pulse={inv.status === "running"}
        actions={
          <>
            <StatusBadge status={inv.status} />
            {inv.issue_url && (
              <ButtonLink href={inv.issue_url} external variant="outline" size="md">
                Issue <ExternalLink className="size-3.5" />
              </ButtonLink>
            )}
          </>
        }
      >
        <p className="font-mono text-xs">id: {inv.id}</p>
        {(startTime || endTime) && (
          <p className="mt-0.5 font-mono text-xs">
            {startTime && <>started {fmtUtc(startTime)}</>}
            {startTime && endTime && " · "}
            {endTime && <>finished {fmtUtc(endTime)}</>}
          </p>
        )}
      </PageHead>

      {(inv.status === "queued" || inv.status === "running") && <LiveStream investigationId={inv.id} />}

      {inv.status === "failed" && (
        <div className="module p-5">
          <ModuleHead tone="danger">
            <AlertTriangle /> Investigation failed
          </ModuleHead>
          <pre className="mt-4 font-mono text-sm whitespace-pre-wrap text-destructive">
            {inv.error || "Unknown error"}
          </pre>
        </div>
      )}

      {inv.status === "completed" && (
        <div className="space-y-12">
          {/* The report, printed by the engine, and what it cost. */}
          <section className="space-y-6">
            <SectionHead index="01" label="Report" tone="success" />
            <div>
              <Slot />
              <Ticket className="mx-auto -mt-2 w-[96%]">
                <div className="pb-6 sm:px-3">
                  {inv.markdown_report ? (
                    <ReportMarkdown markdown={inv.markdown_report} paper />
                  ) : (
                    <p className="text-sm text-paper-muted italic">
                      No report body: the investigation completed but produced no markdown.
                    </p>
                  )}
                </div>
              </Ticket>
            </div>
            <InvestigationCostCard id={inv.id} />
          </section>

          {/* Autonomous pilot (v3). Suspense'd because the latest-pilot API
              call is the only thing on the page that can be slow when the
              backend has just started. */}
          <section className="space-y-6">
            <SectionHead index="02" label="Autonomous fix" />
            <Suspense fallback={<PilotPanelSkeleton />}>
              <PilotPanel investigationId={inv.id} />
            </Suspense>
          </section>

          <section className="space-y-6">
            <SectionHead index="03" label="Draft a comment" />
            <PitchDrafter investigationId={inv.id} initialPitch={inv.pitch_md} />
          </section>
        </div>
      )}
    </div>
  );
}

function fmtUtc(iso: string): string {
  try {
    return new Date(iso).toUTCString().replace(" GMT", "");
  } catch {
    return iso;
  }
}
