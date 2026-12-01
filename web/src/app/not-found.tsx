import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { EmptyModule } from "@/components/board";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <EmptyModule
        as="h1"
        icon={Compass}
        title="Lost the trail"
        className="w-full max-w-md"
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <ButtonLink href="/" size="md">
              Home
            </ButtonLink>
            <ButtonLink href="/dashboard" variant="outline" size="md">
              Dashboard
            </ButtonLink>
          </div>
        }
      >
        We couldn&apos;t find that page. Maybe the URL drifted, or maybe the
        investigation belonged to a different user.
      </EmptyModule>
    </div>
  );
}
