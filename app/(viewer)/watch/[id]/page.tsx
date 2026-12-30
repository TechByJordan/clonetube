import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { LockedPlayer } from "@/components/locked-player";
import { Player } from "@/components/player";
import { RefreshLinks } from "@/components/refresh-links";
import { UpNextSidebar } from "@/components/up-next-sidebar";
import { formatAge } from "@/lib/format";
import { firstExpiry, playerSource, thumbUrl } from "@/lib/imagekit";
import { getUpNext } from "@/lib/public-videos";
import { getWatchVideo } from "@/lib/watch";

// Links expire and access can change, so this page is made fresh every time.
export const dynamic = "force-dynamic";

type WatchPageProps = { params: Promise<{ id: string }> };

/**
 * The page and its title share one lookup, so the title can't show a video the
 * page would hide. Hidden drafts and missing videos both end here as not found.
 */
const findVideo = cache(async (id: string) => (await getWatchVideo(id)) ?? notFound());

export async function generateMetadata({ params }: WatchPageProps): Promise<Metadata> {
  const { video } = await findVideo((await params).id);
  return { title: `${video.title} | CloneTube` };
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { video, canPlay } = await findVideo((await params).id);

  const upNext = (await getUpNext(video)).map((next) => ({
    ...next,
    thumbnailUrl: thumbUrl(next, next.thumb_offset_seconds),
  }));
  const thumbnailUrl = thumbUrl(video, video.thumb_offset_seconds);
  const channelName = video.channel.channel_name;

  return (
    <div className="mx-auto grid max-w-[110rem] gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <RefreshLinks
        {...firstExpiry([thumbnailUrl, ...upNext.map((next) => next.thumbnailUrl)])}
      />
      <div className="min-w-0">
        {canPlay ? (
          <Player
            key={video.id}
            videoId={video.id}
            title={video.title}
            {...playerSource(video)}
          />
        ) : (
          <LockedPlayer videoId={video.id} thumbnailUrl={thumbnailUrl} />
        )}

        <h1 className="mt-4 break-words text-xl font-bold tracking-tight sm:text-2xl">
          {video.title}
        </h1>
        <div className="mt-3 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-raised font-semibold text-muted"
          >
            {channelName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{channelName}</p>
            <p className="text-sm text-muted">
              {video.is_published
                ? formatAge(video.created_at)
                : "Draft. Only you can see this page."}
            </p>
          </div>
        </div>
        {video.description && <Description text={video.description} />}
      </div>
      <UpNextSidebar videos={upNext} />
    </div>
  );
}

function Description({ text }: { text: string }) {
  const style = "whitespace-pre-line break-words";
  const isLong = text.length > 240 || text.split("\n").length > 3;

  return (
    <div className="mt-4 max-w-3xl rounded-lg bg-surface p-4 text-[0.9375rem]">
      {isLong ? (
        <details className="group">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className={`${style} line-clamp-3 group-open:line-clamp-none`}>
              {text}
            </span>
            <span className="mt-2 block font-semibold group-open:hidden">Show more</span>
            <span className="mt-2 hidden font-semibold group-open:block">Show less</span>
          </summary>
        </details>
      ) : (
        <p className={style}>{text}</p>
      )}
    </div>
  );
}
