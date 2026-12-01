import Link from "next/link";
import { Brain } from "lucide-react";
import { fapi } from "@/lib/api/server";
import { ASIDE_LINK, ModuleHead } from "@/components/board";
import { Badge } from "@/components/ui/badge";

const TOP_N = 6;

export async function ProfileCard() {
  const profile = await fapi.profile();

  return (
    <section className="module flex h-full flex-col p-6">
      <ModuleHead
        aside={
          <Link href="/profile" className={ASIDE_LINK}>
            {profile ? "Manage" : "Start"} →
          </Link>
        }
      >
        <Brain /> Your profile
      </ModuleHead>

      <h2 className="display-caps mt-6 text-3xl leading-none">
        {profile ? (profile.experience_signal ?? "Developer") : "Get profiled"}
      </h2>

      {profile ? (
        <div className="mt-5 space-y-4">
          <ChipRow label="Languages" items={profile.languages} />
          {profile.frameworks.length > 0 && <ChipRow label="Frameworks" items={profile.frameworks} />}
        </div>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          We&apos;ll scan your top active repos to figure out what you build:
          languages, frameworks, domains, and experience level.
        </p>
      )}
    </section>
  );
}

function ChipRow({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="eyebrow mb-2">{label}</p>
      {items.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {items.slice(0, TOP_N).map((i) => (
            <Badge key={i} variant="secondary">
              {i}
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-sm text-muted-foreground">—</span>
      )}
    </div>
  );
}
