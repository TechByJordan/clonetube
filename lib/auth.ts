import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** The signed-in user's id, or null. The token is verified, not just read. */
export const getUserId = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
});

/** The signed-in user's channel, or null when signed out. */
export const getCurrentChannel = cache(async () => {
  const userId = await getUserId();
  if (!userId) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, channel_name")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error("Couldn't load your channel.", { cause: error });

  return data as { id: string; channel_name: string } | null;
});

/** Shown when a watch-only account tries to change something. */
export const WATCH_ONLY = "This account can only watch videos.";

/**
 * Whether the signed-in user may upload, edit, publish and delete. The database
 * enforces the same list, except for uploads: those go straight to ImageKit, so
 * this check is all that stops them. Any failure counts as no.
 */
export const canCreate = cache(async (): Promise<boolean> => {
  if (!(await getUserId())) return false;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("can_create");
  if (error) console.error("Couldn't check an account's access:", error.code, error.message);
  return !error && data === true;
});

/**
 * For studio pages and layouts. Call it in every studio page as well as the
 * layout, because layouts don't run again when moving between pages.
 */
export async function requireCreatorId(): Promise<string> {
  const userId = await getUserId();
  if (!userId) redirect("/sign-in?next=/studio");
  if (!(await canCreate())) redirect("/");
  return userId;
}
