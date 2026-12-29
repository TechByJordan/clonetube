import Link from "next/link";
import { Thumbnail } from "@/components/thumbnail";
import { getCurrentChannel, requireCreatorId } from "@/lib/auth";
import { formatDuration } from "@/lib/format";
import { thumbUrl } from "@/lib/imagekit";
import { getOwnVideos } from "@/lib/studio-videos";

const formatDate = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export default async function StudioPage() {
  await requireCreatorId();
  const [channel, videos] = await Promise.all([getCurrentChannel(), getOwnVideos()]);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight">
          {channel?.channel_name ?? "Studio"}
        </h1>
        <Link
          href="/studio/upload"
          className="rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
        >
          Upload videos
        </Link>
      </div>

      {videos.length === 0 ? (
        <p className="mt-6 text-muted">Videos you upload will appear here.</p>
      ) : (
        <table className="mt-6 w-full table-fixed text-left text-sm">
          <caption className="sr-only">Your videos</caption>
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className="py-3 pr-4 font-medium">Video</th>
              <th scope="col" className="w-24 py-3 font-medium sm:w-32">Status</th>
              <th scope="col" className="hidden w-24 py-3 font-medium sm:table-cell">Length</th>
              <th scope="col" className="hidden w-32 py-3 font-medium md:table-cell">Uploaded</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {videos.map((video) => (
              <tr key={video.id} className="align-top">
                <td className="py-4 pr-4">
                  <Link
                    href={`/studio/videos/${video.id}`}
                    className="flex flex-col gap-3 hover:underline sm:flex-row sm:items-center"
                  >
                    <span className="block w-28 shrink-0 sm:w-36">
                      <Thumbnail src={thumbUrl(video, video.thumb_offset_seconds)} />
                    </span>
                    <span className="line-clamp-2 min-w-0 break-words text-base font-medium">
                      {video.title}
                    </span>
                  </Link>
                </td>
                <td className="py-4">
                  <span className={video.is_published ? "font-medium" : "text-muted"}>
                    {video.is_published ? "Published" : "Draft"}
                  </span>
                  {video.is_members_only && (
                    <span className="mt-1 block text-accent">Members only</span>
                  )}
                </td>
                <td className="hidden py-4 tabular-nums text-muted sm:table-cell">
                  {video.duration_seconds === null
                    ? "Preparing"
                    : formatDuration(video.duration_seconds)}
                </td>
                <td className="hidden py-4 text-muted md:table-cell">
                  {formatDate.format(new Date(video.created_at))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
