import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteVideo } from "@/components/delete-video";
import { ThumbPicker } from "@/components/thumb-picker";
import { VideoDetailsForm } from "@/components/video-details-form";
import { VideoToggles } from "@/components/video-toggles";
import { thumbUrl } from "@/lib/imagekit";
import { getOwnVideo } from "@/lib/studio-videos";
import { thumbnailFrames } from "@/lib/video-rules";

export const metadata: Metadata = { title: "Edit video | Private Youtube" };

export default async function EditVideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const video = await getOwnVideo((await params).id);
  if (!video) notFound();

  const frames = thumbnailFrames(video.duration_seconds).map((offset) => ({
    offset,
    url: thumbUrl(video, offset),
  }));

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/studio" className="text-sm font-medium text-muted hover:text-ink">
        Back to your videos
      </Link>
      <h1 className="mt-3 break-words text-2xl font-bold tracking-tight">{video.title}</h1>
      <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,1fr)_20rem]">
        <VideoDetailsForm
          videoId={video.id}
          title={video.title}
          description={video.description}
        />
        <div className="space-y-8">
          <ThumbPicker
            videoId={video.id}
            frames={frames}
            savedOffset={video.thumb_offset_seconds}
          />
          <VideoToggles
            videoId={video.id}
            isPublished={video.is_published}
            isMembersOnly={video.is_members_only}
          />
          <DeleteVideo videoId={video.id} title={video.title} />
        </div>
      </div>
    </div>
  );
}
