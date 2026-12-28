import Link from "next/link";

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
      <header className="sticky top-0 z-10 border-b border-line bg-canvas">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-sm text-[1.0625rem] font-bold tracking-tight"
          >
            <Logo />
            Private Youtube
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/studio"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-muted hover:bg-raised hover:text-ink"
            >
              Studio
            </Link>
            <Link
              href="/sign-in"
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-strong"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className="px-4 pb-16 pt-5 sm:px-6">
        {children}
      </main>
    </>
  );
}

/** A play mark cut out of a keyhole-shaped plate. */
function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
      <path
        fill="var(--color-accent)"
        d="M12 1a8 8 0 0 0-4.6 14.55L5.6 22a.8.8 0 0 0 .77 1h11.26a.8.8 0 0 0 .77-1l-1.8-6.45A8 8 0 0 0 12 1Z"
      />
      <path fill="var(--color-canvas)" d="M9.8 5.4v7.2L15.8 9z" />
    </svg>
  );
}
