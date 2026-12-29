import { signPlayerAddress } from "@/lib/imagekit";
import { getWatchVideo } from "@/lib/watch";

const HEADERS = { "Cache-Control": "private, no-store" };

/** One answer for every refusal, so it never shows whether a draft exists. */
const refuse = () =>
  new Response("This video isn't available.", { status: 404, headers: HEADERS });

/**
 * POST { videoId, url } -> the signed link as plain text, for the player.
 * The body only says what is wanted. Who is asking comes from the session, and
 * everything about the video comes from the database.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const url = body?.url;
  if (typeof url !== "string" || url.length > 2000) return refuse();

  const found = await getWatchVideo(body.videoId);
  if (!found?.canPlay) return refuse();

  const signed = signPlayerAddress(found.video, url);
  return signed ? new Response(signed, { headers: HEADERS }) : refuse();
}
