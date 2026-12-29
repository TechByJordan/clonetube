"use server";

import type { AuthError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/safe-next-path";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  notice?: string;
  /** Typed values to put back in the form. Never the password. */
  email?: string;
  channelName?: string;
};

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function describe(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match. Check both and try again.";
    case "email_not_confirmed":
      return "Confirm your email first. Use the link we sent you.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Sign in instead.";
    case "weak_password":
      return "Choose a stronger password.";
    case "email_address_invalid":
    case "validation_failed":
      return "Enter an email address you can receive mail at.";
    case "email_address_not_authorized":
      return "We can't send a confirmation email to this address.";
    case "signup_disabled":
      return "New accounts are turned off right now.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a few minutes and try again.";
    default:
      console.error("Auth error:", error.code ?? error.name, error.status);
      return "Something went wrong on our side. Try again in a moment.";
  }
}

export async function signIn(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = text(formData, "email").trim();
  const password = text(formData, "password");
  if (!email || !password) {
    return { email, error: "Enter your email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { email, error: describe(error) };

  revalidatePath("/", "layout");
  redirect(safeNextPath(formData.get("next")));
}

export async function signUp(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const channelName = text(formData, "channel_name").trim();
  const email = text(formData, "email").trim();
  const password = text(formData, "password");
  const typed = { email, channelName };

  if (!channelName || channelName.length > 50) {
    return { ...typed, error: "Enter a channel name of up to 50 characters." };
  }
  if (!email) return { ...typed, error: "Enter your email." };
  if (password.length < 8) {
    return { ...typed, error: "Use a password of at least 8 characters." };
  }

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // handle_new_user() in the database copies this into the profile.
      data: { channel_name: channelName },
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });
  if (error) return { ...typed, error: describe(error) };

  // No session means "Confirm email" is on in Supabase.
  if (!data.session) {
    return { notice: `Check ${email} for a link to finish signing up.` };
  }

  revalidatePath("/", "layout");
  redirect(safeNextPath(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  // "local" signs out this browser only, not the person's other devices.
  await supabase.auth.signOut({ scope: "local" });

  revalidatePath("/", "layout");
  redirect("/");
}
