import { canCreate, getUserId, WATCH_ONLY } from "@/lib/auth";
import { findOwnPrivateVideo } from "@/lib/imagekit";
import { createClient } from "@/lib/supabase/server";
import { TITLE_MAX } from "@/lib/video-rules";

const UNIQUE_VIOLATION = "23505";

/**
 * POST { fileId, title } -> checks the uploaded file with ImageKit, then saves
 * it as a draft. Safe to repeat: the same file is only saved once.
 */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return Response.json({ error: "Sign in to save this video." }, { status: 401 });
  }
  if (!(await canCreate())) {
    return Response.json({ error: WATCH_ONLY }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const fileId = body?.fileId;
  if (typeof fileId !== "string" || !/^[\w-]{1,64}$/.test(fileId)) {
    return Response.json({ error: "That upload isn't valid." }, { status: 400 });
  }
  const title = typeof body.title === "string" ? body.title.trim().slice(0, TITLE_MAX) : "";

  let file;
  try {
    file = await findOwnPrivateVideo(fileId, userId);
  } catch (error) {
    console.error("Couldn't check an upload with ImageKit:", error);
    return Response.json(
      { error: "Couldn't check the upload. Try again." },
      { status: 502 },
    );
  }
  if (!file) {
    return Response.json(
      { error: "This file isn't a video you uploaded here." },
      { status: 422 },
    );
  }

  // The user's own session, so the database access rules apply.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("videos")
    .insert({
      creator_id: userId,
      title: title || "Untitled",
      ik_file_id: file.fileId,
      ik_path: file.path,
      duration_seconds: file.durationSeconds,
    })
    .select("id")
    .single();
  if (!error) return Response.json({ id: data.id }, { status: 201 });

  if (error.code === UNIQUE_VIOLATION) {
    const { data: saved } = await supabase
      .from("videos")
      .select("id")
      .eq("ik_file_id", file.fileId)
      .eq("creator_id", userId)
      .maybeSingle();
    if (saved) return Response.json({ id: saved.id });
  }

  console.error("Couldn't save a video:", error.code, error.message);
  return Response.json({ error: "Couldn't save the video. Try again." }, { status: 500 });
}
