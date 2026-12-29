import Link from "next/link";

/** The wordmark, linking home. The mark is a play sign cut out of a keyhole. */
export function Logo() {
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-2.5 rounded-sm text-[1.0625rem] font-bold tracking-tight"
    >
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
        <path
          fill="var(--color-accent)"
          d="M12 1a8 8 0 0 0-4.6 14.55L5.6 22a.8.8 0 0 0 .77 1h11.26a.8.8 0 0 0 .77-1l-1.8-6.45A8 8 0 0 0 12 1Z"
        />
        <path fill="var(--color-canvas)" d="M9.8 5.4v7.2L15.8 9z" />
      </svg>
      Private Youtube
    </Link>
  );
}
