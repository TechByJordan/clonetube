const BASE = "http://internal.invalid";

/**
 * Returns `value` only if it is a path on this site, otherwise "/".
 * Stops links like /sign-in?next=https://evil.example from sending people away.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";

  const url = URL.parse(value, BASE);
  if (!url || url.origin !== BASE || url.pathname.startsWith("//")) return "/";

  return url.pathname + url.search;
}
