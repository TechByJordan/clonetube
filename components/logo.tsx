import Link from "next/link";

/**
 * The wordmark, linking home. The mark is a video frame with its clone behind
 * it. Keep app/icon.svg the same shape.
 */
export function Logo({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="flex shrink-0 items-center gap-2 rounded-sm text-lg font-bold tracking-tight"
    >
      <svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          d="M7.5 4.5h12a2.6 2.6 0 0 1 2.6 2.6v7.4"
        />
        <rect x="1.5" y="8" width="17" height="12.5" rx="2.8" fill="var(--color-accent)" />
        <path
          stroke="var(--color-on-accent)"
          strokeWidth="1.8"
          strokeLinecap="round"
          d="M5 16.8h10"
        />
        <circle cx="8.6" cy="16.8" r="1.9" fill="var(--color-on-accent)" />
      </svg>
      CloneTube
    </Link>
  );
}
