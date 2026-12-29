import Link from "next/link";
import { getCurrentChannel, requireUserId } from "@/lib/auth";

export default async function StudioPage() {
  await requireUserId();
  const channel = await getCurrentChannel();

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">
        {channel?.channel_name ?? "Studio"}
      </h1>
      <p className="mt-2 text-muted">Videos you upload will appear here.</p>
      <Link
        href="/studio/upload"
        className="mt-5 inline-block rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
      >
        Upload videos
      </Link>
    </>
  );
}
