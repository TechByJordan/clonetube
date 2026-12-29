"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canCreate, getUserId, WATCH_ONLY } from "@/lib/auth";
import { deleteVideoFile } from "@/lib/imagekit";
import { isVideoId } from "@/lib/studio-videos";
import { createClient } from "@/lib/supabase/server";
import { DESCRIPTION_MAX, thumbnailFrames, TITLE_MAX } from "@/lib/video-rules";

export type ActionResult = { error?: string };

const SIGNED_OUT = "You're signed out. Sign in and try again.";
const NOT_YOURS = "This video doesn't exist, or it isn't yours.";
const INVALID = "That change isn't valid.";

/** The signed-in creator, or why this person can't change videos. */
async function getCreator(): Promise<
  { userId: string; error?: never } | { userId?: never; error: string }
> {
  const userId = await getUserId();
  if (!userId) return { error: SIGNED_OUT };
  if (!(await canCreate())) return { error: WATCH_ONLY };
  return { userId };
}

/** Changes one of the signed-in creator's own videos. */
async function updateOwnVideo(
  videoId: unknown,
  changes: Record<string, string | number | boolean>,
): Promise<ActionResult> {
  const { userId, error: refusal } = await getCreator();
  if (refusal !== undefined) return { error: refusal };
  if (!isVideoId(videoId)) return { error: NOT_YOURS };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("videos")
    .update(changes)
    .eq("id", videoId)
    .eq("creator_id", userId)
    .select("id");
  if (error) {
    console.error("Couldn't update a video:", error.code, error.message);
    return { error: "Couldn't save that. Try again." };
  }
  if (data.length === 0) return { error: NOT_YOURS };

  revalidatePath("/", "layout");
  return {};
}

export type DetailsState = ActionResult & {
  saved?: boolean;
  /** Typed values to put back in the form after an error. */
  title?: string;
  description?: string;
};

export async function updateDetails(
  videoId: string,
  _previous: DetailsState,
  formData: FormData,
): Promise<DetailsState> {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const typed = { title, description };

  if (!title) return { ...typed, error: "Enter a title." };
  if (title.length > TITLE_MAX) {
    return { ...typed, error: `Use a title of up to ${TITLE_MAX} characters.` };
  }
  if (description.length > DESCRIPTION_MAX) {
    return {
      ...typed,
      error: `Use a description of up to ${DESCRIPTION_MAX} characters.`,
    };
  }

  const { error } = await updateOwnVideo(videoId, { title, description });
  return error ? { ...typed, error } : { saved: true };
}

export async function setPublished(videoId: string, value: boolean): Promise<ActionResult> {
  if (typeof value !== "boolean") return { error: INVALID };
  return updateOwnVideo(videoId, { is_published: value });
}

export async function setMembersOnly(videoId: string, value: boolean): Promise<ActionResult> {
  if (typeof value !== "boolean") return { error: INVALID };
  return updateOwnVideo(videoId, { is_members_only: value });
}

export async function saveThumbnail(videoId: string, offset: number): Promise<ActionResult> {
  const { userId, error: refusal } = await getCreator();
  if (refusal !== undefined) return { error: refusal };
  if (!isVideoId(videoId)) return { error: NOT_YOURS };

  const supabase = await createClient();
  const { data: video, error } = await supabase
    .from("videos")
    .select("duration_seconds")
    .eq("id", videoId)
    .eq("creator_id", userId)
    .maybeSingle();
  if (error) return { error: "Couldn't save that. Try again." };
  if (!video) return { error: NOT_YOURS };
  // Only the offered frames, so each video has a known, small cost.
  if (!thumbnailFrames(video.duration_seconds).includes(offset)) return { error: INVALID };

  return updateOwnVideo(videoId, { thumb_offset_seconds: offset });
}

/**
 * Deletes the file first, then the row. If anything fails the row is still
 * there, so the creator can try again, and a file that is already gone counts
 * as deleted.
 */
export async function deleteVideo(videoId: string): Promise<ActionResult> {
  const { userId, error: refusal } = await getCreator();
  if (refusal !== undefined) return { error: refusal };
  if (!isVideoId(videoId)) return { error: NOT_YOURS };

  const supabase = await createClient();
  const { data: video, error: readError } = await supabase
    .from("videos")
    .select("ik_file_id, ik_path")
    .eq("id", videoId)
    .eq("creator_id", userId)
    .maybeSingle();
  if (readError) return { error: "Couldn't delete the video. Try again." };
  if (!video) return { error: NOT_YOURS };

  try {
    if ((await deleteVideoFile(video)) === "mismatch") {
      console.error("Not deleted: the ImageKit file isn't at the path of video", videoId);
      return {
        error: "The stored file doesn't match this video, so nothing was deleted.",
      };
    }
  } catch (error) {
    console.error("Couldn't delete a video file:", error);
    return { error: "Couldn't delete the video file. Try again." };
  }

  const { error: deleteError } = await supabase
    .from("videos")
    .delete()
    .eq("id", videoId)
    .eq("creator_id", userId);
  if (deleteError) {
    console.error("Couldn't delete a video row:", deleteError.code, deleteError.message);
    return {
      error: "The video file is deleted, but the video is still listed. Try again to finish.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/studio");
}
