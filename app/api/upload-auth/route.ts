import { getUserId } from "@/lib/auth";
import { createUploadTicket } from "@/lib/imagekit";
import { videoExtension } from "@/lib/upload-rules";

/** POST { fileName } -> permission to upload one file. */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return Response.json({ error: "Sign in to upload videos." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  // Only the file type is used. The server picks the stored name.
  const extension =
    typeof body?.fileName === "string" ? videoExtension(body.fileName) : null;
  if (!extension) {
    return Response.json(
      { error: "Choose an MP4, MOV, M4V or WebM video." },
      { status: 400 },
    );
  }

  return Response.json(createUploadTicket(userId, extension), {
    headers: { "Cache-Control": "no-store" },
  });
}
