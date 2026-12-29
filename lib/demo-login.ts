import "server-only";

/**
 * The shared demo login to show on the sign-in page, or null unless both
 * settings are filled in. Everyone who opens that page can see it, so only use
 * a locked, watch-only account.
 */
export function getDemoLogin(): { email: string; password: string } | null {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  return email && password ? { email, password } : null;
}
