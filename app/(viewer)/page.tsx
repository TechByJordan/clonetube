import { VideoCard } from "@/components/video-card";
import { placeholderVideos } from "@/lib/placeholder-videos";

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Latest videos</h1>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1800px]:grid-cols-5">
        {placeholderVideos.map(({ id, still, ...video }) => (
          <li key={id}>
            <VideoCard
              {...video}
              thumbnail={
                <div className="size-full" style={{ background: still }} />
              }
            />
          </li>
        ))}
      </ul>
    </>
  );
}
