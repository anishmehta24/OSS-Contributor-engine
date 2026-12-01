import { MarketingNav } from "@/components/marketing-nav";
import { MarketingFooter } from "@/components/marketing-footer";

/**
 * Public pages sit in a frame: a centred column with hairline guides down
 * both sides, the way a drawing sheet has a border.
 */
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <div className="flex flex-1 flex-col px-4 sm:px-6">
        <main className="mx-auto w-full max-w-6xl flex-1 border-x border-border">{children}</main>
      </div>
      <MarketingFooter />
    </div>
  );
}
