import { VideoCard } from "@/components/video-card";
import { formatAge } from "@/lib/format";
import type { PublicVideo } from "@/lib/public-videos";

export function UpNextSidebar({
  videos,
}: {
  videos: (PublicVideo & { thumbnailUrl: string })[];
}) {
  if (videos.length === 0) return null;

  return (
    <aside aria-labelledby="up-next">
      <h2 id="up-next" className="text-lg font-bold tracking-tight">
        Up next
      </h2>
      <ul className="mt-4 space-y-4">
        {videos.map((video) => (
          <li key={video.id}>
            <VideoCard
              compact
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
    </aside>
  );
}
