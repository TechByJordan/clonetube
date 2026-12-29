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
    </>
  );
}
