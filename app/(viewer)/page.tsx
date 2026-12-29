import Link from "next/link";
import { VideoGrid } from "@/components/video-grid";
import { canCreate } from "@/lib/auth";
import { getPublishedVideos } from "@/lib/public-videos";

// Thumbnail links expire, so this page is made fresh for every request.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const videos = await getPublishedVideos();

  if (videos.length === 0) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">No videos yet</h1>
        <p className="mt-2 text-muted">
          Videos appear here as soon as a channel publishes them.
        </p>
        {(await canCreate()) && (
          <Link
            href="/studio/upload"
            className="mt-6 inline-block rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
          >
            Upload videos
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      <h1 className="sr-only">Latest videos</h1>
      <VideoGrid videos={videos} />
    </>
  );
}
