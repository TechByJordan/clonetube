import "server-only";
import { createClient } from "@/lib/supabase/server";

export type PublicVideo = {
  id: string;
  title: string;
  ik_path: string;
  duration_seconds: number | null;
  thumb_offset_seconds: number;
  is_members_only: boolean;
  created_at: string;
  channel: { channel_name: string };
};

/** Every channel's published videos, newest first. */
export async function getPublishedVideos(): Promise<PublicVideo[]> {
  const supabase = await createClient();
  // The database also lets creators read their own drafts, so the published
  // filter is needed here.
  const { data, error } = await supabase
    .from("videos")
    .select(
      "id, title, ik_path, duration_seconds, thumb_offset_seconds, is_members_only, created_at, channel:profiles!inner(channel_name)",
    )
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .overrideTypes<PublicVideo[], { merge: false }>();
  if (error) throw new Error("Couldn't load the videos.", { cause: error });
  return data;
}
