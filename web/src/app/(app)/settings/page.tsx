import type { Metadata } from "next";
import { LogOut, Settings as SettingsIcon, Trash2, UserRound } from "lucide-react";
import { fapi } from "@/lib/api/server";
import { GitHubIcon } from "@/components/icons";
import { ModuleHead, PageHead, type Tone } from "@/components/board";
import { Button } from "@/components/ui/button";
import { DeleteAccountButton } from "@/components/settings/delete-account-button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const me = await fapi.me();
  // Layout already redirects if me is null, but TypeScript doesn't know that.
  if (!me) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHead icon={SettingsIcon} label="Settings" title="Account" />

      <div className="space-y-5">
        <SettingsModule
          plate={<><UserRound /> Signed in</>}
          tone="success"
          note="Identity is sourced from GitHub OAuth."
        >
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <Row label="Name" value={me.name?.trim() || "—"} />
            <Row label="GitHub login" value={`@${me.github_login}`} mono>
              <a
                href={`https://github.com/${me.github_login}`}
                target="_blank"
                rel="noreferrer"
                className="ml-2 inline-flex text-muted-foreground transition-colors duration-200 ease-in-out hover:text-foreground"
                aria-label="Open GitHub profile"
              >
                <GitHubIcon className="size-3.5" />
              </a>
            </Row>
            <Row label="GitHub user id" value={String(me.github_id)} mono />
            <Row label="OAuth token" value={me.has_oauth_token ? "stored (encrypted)" : "missing"} />
          </dl>
        </SettingsModule>

        <SettingsModule
          plate={<><LogOut /> Session</>}
          tone="off"
          note={
            <>
              Sign out clears the session cookie on this device. It does not
              revoke the GitHub OAuth grant: do that from{" "}
              <a
                href="https://github.com/settings/applications"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                GitHub → Authorized OAuth Apps
              </a>
              .
            </>
          }
        >
          <form action="/api/auth/logout" method="POST">
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="mr-2 size-3.5" />
              Sign out
            </Button>
          </form>
        </SettingsModule>

        <SettingsModule
          plate={<><Trash2 /> Danger zone</>}
          tone="danger"
          note="Permanent and irreversible. Removes your profile, investigations, pitches, agent run telemetry, and stored OAuth token."
          className="border-destructive/30"
        >
          <DeleteAccountButton login={me.github_login} />
        </SettingsModule>
      </div>
    </div>
  );
}

/** A settings group: plate and light, a line about it, then its controls. */
function SettingsModule({
  plate,
  tone,
  note,
  className,
  children,
}: {
  plate: React.ReactNode;
  tone: Tone;
  note: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("module p-5 sm:p-6", className)}>
      <ModuleHead tone={tone}>{plate}</ModuleHead>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{note}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Row({
  label,
  value,
  mono = false,
  children,
}: {
  label: string;
  value: string;
  mono?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="eyebrow">{label}</dt>
      <dd className={cn("flex items-center text-sm", mono && "font-mono")}>
        {value}
        {children}
      </dd>
    </div>
  );
}
