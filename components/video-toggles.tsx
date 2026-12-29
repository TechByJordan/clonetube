"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setMembersOnly, setPublished, type ActionResult } from "@/lib/actions/videos";

export function VideoToggles({
  videoId,
  isPublished,
  isMembersOnly,
}: {
  videoId: string;
  isPublished: boolean;
  isMembersOnly: boolean;
}) {
  return (
    <div className="divide-y divide-line">
      <Toggle
        label="Published"
        hint="When off, only you can see this video."
        value={isPublished}
        save={(value) => setPublished(videoId, value)}
      />
      <Toggle
        label="Members only"
        hint="Everyone sees the title and thumbnail. Only signed-in people can watch."
        value={isMembersOnly}
        save={(value) => setMembersOnly(videoId, value)}
      />
    </div>
  );
}

function Toggle({
  label,
  hint,
  value,
  save,
}: {
  label: string;
  hint: string;
  value: boolean;
  save: (value: boolean) => Promise<ActionResult>;
}) {
  // Shows the new value at once, and falls back to the saved one on failure.
  const [shown, setShown] = useOptimistic(value);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function toggle() {
    const next = !shown;
    setError(undefined);
    startTransition(async () => {
      setShown(next);
      try {
        const result = await save(next);
        setError(result.error);
      } catch {
        setError("The connection was lost. Try again.");
      }
    });
  }

  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <label className="flex cursor-pointer items-start justify-between gap-4">
        <span>
          <span className="block font-medium">{label}</span>
          <span className="mt-0.5 block text-sm text-muted">{hint}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={shown}
          onChange={toggle}
          className="relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-muted/50 transition-colors before:absolute before:left-1 before:top-1 before:size-4 before:rounded-full before:bg-ink before:transition-transform checked:bg-accent checked:before:translate-x-5 checked:before:bg-on-accent motion-reduce:before:transition-none"
        />
      </label>
      <p role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">
        {error}
      </p>
    </div>
  );
}
