import { SiteHeader } from "@/components/site-header";

export default function ViewerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-20 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to videos
      </a>
      <SiteHeader />
      <main id="main" className="px-4 pb-16 pt-5 sm:px-6">
        {children}
      </main>
    </>
  );
}
