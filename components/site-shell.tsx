import { SideMenu } from "@/components/side-menu";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getUserId } from "@/lib/auth";

/** The top bar, left menu and footer around every page except sign-in and sign-up. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const isSignedIn = (await getUserId()) !== null;

  return (
    <>
      <a
        href="#main"
        className="sr-only z-30 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <SiteHeader />
      <div className="flex">
        <SideMenu isSignedIn={isSignedIn} />
        <div className="flex min-h-[calc(100dvh-3.5rem)] min-w-0 flex-1 flex-col">
          <main id="main" className="flex-1 px-4 pb-16 pt-5 sm:px-6">
            {children}
          </main>
          <SiteFooter />
        </div>
      </div>
    </>
  );
}
