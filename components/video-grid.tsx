import { RefreshLinks } from "@/components/refresh-links";
import { VideoCard } from "@/components/video-card";
import { formatAge } from "@/lib/format";
import { firstExpiry, thumbUrl } from "@/lib/imagekit";
import type { PublicVideo } from "@/lib/public-videos";

/** Signs each thumbnail. Needs at least one video. */
export function VideoGrid({ videos }: { videos: PublicVideo[] }) {
  const cards = videos.map((video) => ({
    ...video,
    thumbnailUrl: thumbUrl(video, video.thumb_offset_seconds),
  }));

  return (
    <>
      <RefreshLinks {...firstExpiry(cards.map((video) => video.thumbnailUrl))} />
      <ul className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 min-[1700px]:grid-cols-4 min-[2100px]:grid-cols-5">
        {cards.map((video) => (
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
