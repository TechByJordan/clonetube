import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { NotFoundMessage } from "@/components/not-found-message";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = { title: "Page not found | CloneTube" };

/** For addresses that match no page. These have no layout, so it brings its own. */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 items-center px-4 sm:px-6">
        <Logo />
      </header>
      <main className="flex-1 px-4">
        <NotFoundMessage />
      </main>
      <SiteFooter />
    </div>
  );
}
