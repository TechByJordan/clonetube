import Link from "next/link";
import { LockIcon } from "@/components/lock-icon";
import { Thumbnail } from "@/components/thumbnail";
import { formatDuration } from "@/lib/format";

type VideoCardProps = {
  id: string;
  title: string;
  channelName: string;
  published: string;
  durationSeconds: number | null;
  isMembersOnly: boolean;
  /** Signed on the server. */
  thumbnailUrl: string;
  /** Small, with the picture beside the text. */
  compact?: boolean;
};

export function VideoCard({
  id,
  title,
  channelName,
  published,
  durationSeconds,
  isMembersOnly,
  thumbnailUrl,
  compact = false,
}: VideoCardProps) {
  return (
    <article className={`relative ${compact ? "flex gap-3" : ""}`}>
      <div className={`relative overflow-hidden rounded-lg ${compact ? "w-40 shrink-0 self-start" : ""}`}>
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
      <div className={compact ? "min-w-0" : "mt-3 flex gap-3"}>
        {!compact && (
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold text-muted"
          >
            {channelName.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="line-clamp-2 break-words text-[0.9375rem] font-semibold leading-snug">
            {/* The link's ::after covers the whole card. */}
            <Link href={`/watch/${id}`} className="after:absolute after:inset-0">
              {title}
            </Link>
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
