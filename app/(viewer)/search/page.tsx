import type { Metadata } from "next";
import { VideoGrid } from "@/components/video-grid";
import { searchPublishedVideos, searchWords } from "@/lib/public-videos";

// Thumbnail links expire, so this page is made fresh for every request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Search | CloneTube" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const words = searchWords((await searchParams).q);
  if (words.length === 0) {
    return (
      <Message title="Search for a video">
        Type part of a video&apos;s title in the search bar.
      </Message>
    );
  }

  const query = words.join(" ");
  const videos = await searchPublishedVideos(words);
  if (videos.length === 0) {
    return (
      <Message title="No results">
        No video titles match “{query}”. Check the spelling or try fewer words.
      </Message>
    );
  }

  return (
    <>
      <h1 className="mb-5 break-words text-xl font-bold tracking-tight">
        Results for “{query}”
      </h1>
      <VideoGrid videos={videos} />
    </>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 break-words text-muted">{children}</p>
    </div>
  );
}
