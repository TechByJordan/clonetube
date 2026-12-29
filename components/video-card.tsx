import { Thumbnail } from "@/components/thumbnail";
import { formatDuration } from "@/lib/format";

type VideoCardProps = {
  title: string;
  channelName: string;
  published: string;
  durationSeconds: number | null;
  isMembersOnly: boolean;
  /** Signed on the server. */
  thumbnailUrl: string;
};

export function VideoCard({
  title,
  channelName,
  published,
  durationSeconds,
  isMembersOnly,
  thumbnailUrl,
}: VideoCardProps) {
  return (
    <article>
      <div className="relative overflow-hidden rounded-lg">
        <Thumbnail src={thumbnailUrl} />
        {isMembersOnly && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-sm bg-accent px-1.5 py-0.5 text-xs font-semibold text-on-accent">
            <LockIcon />
            Members only
          </span>
        )}
        {durationSeconds !== null && (
          <span className="absolute bottom-2 right-2 rounded-sm bg-canvas/85 px-1.5 py-0.5 text-xs font-medium tabular-nums">
            <span className="sr-only">Length </span>
            {formatDuration(durationSeconds)}
          </span>
        )}
      </div>
      <div className="mt-3 flex gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold text-muted"
        >
          {channelName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug">
            {title}
          </h2>
          <p className="mt-1 truncate text-[0.8125rem] text-muted">
            {channelName}
          </p>
          <p className="text-[0.8125rem] text-muted">{published}</p>
        </div>
      </div>
    </article>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
      <path
        d="M3.75 5V3.75a2.25 2.25 0 0 1 4.5 0V5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect x="2" y="5" width="8" height="6" rx="1.2" fill="currentColor" />
    </svg>
  );
}
