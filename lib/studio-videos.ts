import "server-only";
import { requireCreatorId } from "@/lib/auth";
import { fetchDuration } from "@/lib/imagekit";
import { createClient } from "@/lib/supabase/server";

export type StudioVideo = {
  id: string;
  title: string;
  description: string;
  ik_file_id: string;
  ik_path: string;
  duration_seconds: number | null;
  thumb_offset_seconds: number;
  is_published: boolean;
  is_members_only: boolean;
  created_at: string;
};

const COLUMNS =
  "id, title, description, ik_file_id, ik_path, duration_seconds, thumb_offset_seconds, is_published, is_members_only, created_at";

/** Most ImageKit lookups to make while loading one page. */
const LOOKUPS_PER_PAGE = 10;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isVideoId = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

/** The signed-in creator's videos, drafts included, newest first. */
export async function getOwnVideos(): Promise<StudioVideo[]> {
  const userId = await requireCreatorId();
  const supabase = await createClient();
  // The database also lets people read others' published videos, so the owner
  // filter is needed here.
  const { data, error } = await supabase
    .from("videos")
    .select(COLUMNS)
    .eq("creator_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't load your videos.", { cause: error });

  return fillMissingDurations(data as StudioVideo[], userId);
}

/** One of the signed-in creator's videos, or null. */
export async function getOwnVideo(id: string): Promise<StudioVideo | null> {
  const userId = await requireCreatorId();
  if (!isVideoId(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("videos")
    .select(COLUMNS)
    .eq("id", id)
    .eq("creator_id", userId)
    .maybeSingle();
  if (error) throw new Error("Couldn't load this video.", { cause: error });
  if (!data) return null;

  const [video] = await fillMissingDurations([data as StudioVideo], userId);
  return video;
}

/**
 * ImageKit may not know a video's length right after the upload. This asks
 * again and saves the answer. A failure never stops the page from loading.
 */
async function fillMissingDurations(videos: StudioVideo[], userId: string) {
  const missing = videos
    .filter((v) => v.duration_seconds === null)
    .slice(0, LOOKUPS_PER_PAGE);
  if (missing.length === 0) return videos;

  const supabase = await createClient();
  const found = new Map<string, number>();
  await Promise.all(
    missing.map(async (video) => {
      try {
        const seconds = await fetchDuration(video);
        if (seconds === null) return;
        found.set(video.id, seconds);
        const { error } = await supabase
          .from("videos")
          .update({ duration_seconds: seconds })
          .eq("id", video.id)
          .eq("creator_id", userId)
          .is("duration_seconds", null);
        if (error) throw error;
      } catch (error) {
        console.error("Couldn't fill in a video's duration:", error);
      }
    }),
  );
  return videos.map((v) => ({
    ...v,
    duration_seconds: found.get(v.id) ?? v.duration_seconds,
  }));
}
