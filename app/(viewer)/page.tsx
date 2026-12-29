import Link from "next/link";
import { RefreshLinks } from "@/components/refresh-links";
import { VideoCard } from "@/components/video-card";
import { formatAge } from "@/lib/format";
import { firstExpiry, thumbUrl } from "@/lib/imagekit";
import { getPublishedVideos } from "@/lib/public-videos";

// Thumbnail links expire, so this page is made fresh for every request.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const videos = (await getPublishedVideos()).map((video) => ({
    ...video,
    thumbnailUrl: thumbUrl(video, video.thumb_offset_seconds),
  }));

  if (videos.length === 0) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">No videos yet</h1>
        <p className="mt-2 text-muted">
          Videos appear here as soon as a channel publishes them.
        </p>
        <Link
          href="/studio/upload"
          className="mt-6 inline-block rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
        >
          Upload videos
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="sr-only">Latest videos</h1>
      <RefreshLinks {...firstExpiry(videos.map((video) => video.thumbnailUrl))} />
      <ul className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1800px]:grid-cols-5">
        {videos.map((video) => (
          <li key={video.id}>
            <VideoCard
              id={video.id}
              title={video.title}
              channelName={video.channel.channel_name}
              published={formatAge(video.created_at)}
              durationSeconds={video.duration_seconds}
              isMembersOnly={video.is_members_only}
              thumbnailUrl={video.thumbnailUrl}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
