import "server-only";
import { getUserId } from "@/lib/auth";
import { isVideoId } from "@/lib/studio-videos";
import { createClient } from "@/lib/supabase/server";

type WatchVideo = {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  ik_path: string;
  duration_seconds: number | null;
  thumb_offset_seconds: number;
  is_published: boolean;
  is_members_only: boolean;
  created_at: string;
  channel: { channel_name: string };
};

/**
 * A video this visitor may open, and whether they may play it. The watch page
 * and /api/sign both decide with this, using only the database and the
 * verified session.
 *
 * Null when the video doesn't exist and when it is someone else's draft.
 * Callers must not treat those two differently.
 */
export async function getWatchVideo(
  id: unknown,
): Promise<{ video: WatchVideo; canPlay: boolean } | null> {
  if (!isVideoId(id)) return null;

  const userId = await getUserId();
  const supabase = await createClient();
  const { data: video, error } = await supabase
    .from("videos")
    .select(
      "id, creator_id, title, description, ik_path, duration_seconds, thumb_offset_seconds, is_published, is_members_only, created_at, channel:profiles!inner(channel_name)",
    )
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<WatchVideo, { merge: false }>();
  if (error) throw new Error("Couldn't load this video.", { cause: error });
  if (!video) return null;

  // The database already hides other people's drafts. This checks again, so a
  // mistake in one place isn't enough to leak one.
  const isOwner = userId !== null && video.creator_id === userId;
  if (!video.is_published && !isOwner) return null;

  return { video, canPlay: !video.is_members_only || userId !== null };
}
