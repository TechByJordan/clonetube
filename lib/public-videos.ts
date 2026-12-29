import "server-only";
import { createClient } from "@/lib/supabase/server";
import { TITLE_MAX } from "@/lib/video-rules";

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

const UP_NEXT_COUNT = 12;

/** Starts a query for published videos, newest first. */
const publishedVideos = (supabase: Awaited<ReturnType<typeof createClient>>) =>
  supabase
    .from("videos")
    .select(
      "id, title, ik_path, duration_seconds, thumb_offset_seconds, is_members_only, created_at, channel:profiles!inner(channel_name)",
    )
    // The database also lets creators read their own drafts, so this filter is
    // needed here.
    .eq("is_published", true)
    .order("created_at", { ascending: false });

/** Every channel's published videos, newest first. */
export async function getPublishedVideos(): Promise<PublicVideo[]> {
  const { data, error } = await publishedVideos(await createClient()).overrideTypes<
    PublicVideo[],
    { merge: false }
  >();
  if (error) throw new Error("Couldn't load the videos.", { cause: error });
  return data;
}

/** The words of a search, cleaned up. Empty when there is nothing to search for. */
export function searchWords(query: unknown): string[] {
  if (typeof query !== "string") return [];
  return query
    .slice(0, TITLE_MAX)
    .replace(/\p{Cc}/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Published videos with every one of these words in the title, newest first. */
export async function searchPublishedVideos(words: string[]): Promise<PublicVideo[]> {
  if (words.length === 0) return [];

  let search = publishedVideos(await createClient());
  for (const word of words) {
    // Escaped, so symbols are matched as typed. ilike() can't do this: Supabase
    // always reads * as a wildcard there.
    search = search.regexIMatch("title", word.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"));
  }
  const { data, error } = await search.overrideTypes<PublicVideo[], { merge: false }>();
  if (error) throw new Error("Couldn't search the videos.", { cause: error });
  return data;
}

/** What to watch after this video: the same channel first, then the newest. */
export async function getUpNext(current: {
  id: string;
  creator_id: string;
}): Promise<PublicVideo[]> {
  const supabase = await createClient();
  const results = await Promise.all([
    publishedVideos(supabase)
      .eq("creator_id", current.creator_id)
      .neq("id", current.id)
      .limit(UP_NEXT_COUNT)
      .overrideTypes<PublicVideo[], { merge: false }>(),
    publishedVideos(supabase)
      .neq("creator_id", current.creator_id)
      .limit(UP_NEXT_COUNT)
      .overrideTypes<PublicVideo[], { merge: false }>(),
  ]);

  const videos = results.flatMap(({ data, error }) => {
    if (error) throw new Error("Couldn't load the next videos.", { cause: error });
    return data;
  });
  return videos.slice(0, UP_NEXT_COUNT);
}
