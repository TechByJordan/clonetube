"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const MARGIN_SECONDS = 60;

/**
 * When this browser should replace each set of links. Kept outside the
 * component so it survives leaving the page and coming back. Counted from when
 * the links arrived, so a wrong clock on the device doesn't matter.
 */
const refreshTimes = new Map<number, number>();

/**
 * Reloads the page's data before its signed links expire. This covers a tab
 * left open and a page restored by the Back button.
 */
export function RefreshLinks({
  expiresAt,
  secondsLeft,
}: {
  /** When the first link on the page expires, in Unix seconds. */
  expiresAt: number;
  /** The same moment, counted from when the server made the page. */
  secondsLeft: number;
}) {
  const router = useRouter();

  useEffect(() => {
    const refreshAt =
      refreshTimes.get(expiresAt) ??
      Date.now() + Math.max(secondsLeft - MARGIN_SECONDS, MARGIN_SECONDS) * 1000;
    refreshTimes.set(expiresAt, refreshAt);

    // A hidden tab waits until someone looks at it again.
    const refreshIfDue = () => {
      if (document.visibilityState === "visible" && Date.now() >= refreshAt) {
        router.refresh();
      }
    };
    const timer = setTimeout(refreshIfDue, Math.max(refreshAt - Date.now(), 0));
    document.addEventListener("visibilitychange", refreshIfDue);
    window.addEventListener("pageshow", refreshIfDue);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refreshIfDue);
      window.removeEventListener("pageshow", refreshIfDue);
    };
  }, [router, expiresAt, secondsLeft]);

  return null;
}
