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

/**
 * For studio pages and layouts. Call it in every studio page as well as the
 * layout, because layouts don't run again when moving between pages.
 */
export async function requireUserId(): Promise<string> {
  const userId = await getUserId();
  if (!userId) redirect("/sign-in?next=/studio");
  return userId;
}
