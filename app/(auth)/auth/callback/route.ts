import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next-path";
import { createClient } from "@/lib/supabase/server";

/**
 * Where confirmation emails lead. Handles both kinds of link:
 *   ?code=...                    Supabase's default email template
 *   ?token_hash=...&type=email   a template that links here directly, which
 *                                also works in a different browser
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");

  let confirmed = false;
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    confirmed = !error;
  } else if (tokenHash && searchParams.get("type") === "email") {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type: "email",
      token_hash: tokenHash,
    });
    confirmed = !error;
  }

  redirect(
    confirmed
      ? safeNextPath(searchParams.get("next"))
      : "/sign-in?error=link",
  );
}
