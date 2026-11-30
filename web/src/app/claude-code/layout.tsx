import { fapi } from "@/lib/api/server";
import { AppNav } from "@/components/app-nav";
import { AppFooter } from "@/components/app-footer";
import { MarketingNav } from "@/components/marketing-nav";
import { MarketingFooter } from "@/components/marketing-footer";

/**
 * /claude-code is public (linked from the landing page) and also part of the
 * app (prefilled from the profile when signed in). So it sits outside both
 * route groups and picks the matching chrome: the app nav for a session, the
 * marketing nav otherwise. A backend that's down just means signed out here.
 */
export default async function ClaudeCodeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await fapi.me().catch(() => null);

  return (
    <div className="flex min-h-screen flex-col">
      {me ? <AppNav me={me} /> : <MarketingNav />}
      <main className="flex-1">{children}</main>
      {me ? <AppFooter /> : <MarketingFooter />}
    </div>
  );
}
