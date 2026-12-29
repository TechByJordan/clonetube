import Link from "next/link";
import { LockIcon } from "@/components/lock-icon";

/**
 * Takes the player's place for signed-out visitors on a members-only video.
 * Never pass it the video's address, only the signed thumbnail.
 */
export function LockedPlayer({
  videoId,
  thumbnailUrl,
}: {
  videoId: string;
  thumbnailUrl: string;
}) {
  const next = encodeURIComponent(`/watch/${videoId}`);

  return (
    <div className="relative grid min-h-64 place-items-center overflow-hidden rounded-lg bg-raised sm:aspect-video">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={thumbnailUrl}
        alt=""
        className="absolute inset-0 size-full scale-105 object-cover blur-sm"
      />
      <div className="absolute inset-0 bg-canvas/75" />
      <div className="relative max-w-sm p-6 text-center">
        <LockIcon className="mx-auto size-8 text-accent" />
        <h2 className="mt-3 text-xl font-bold tracking-tight">
          This video is for members
        </h2>
        <p className="mt-2">Sign in to watch it. Any account works.</p>
        <Link
          href={`/sign-in?next=${next}`}
          className="mt-5 inline-block rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
        >
          Sign in to watch
        </Link>
      </div>
    </div>
  );
}
