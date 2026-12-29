"use client";

import { useEffect, useState, useTransition } from "react";
import { Thumbnail } from "@/components/thumbnail";
import { saveThumbnail } from "@/lib/actions/videos";
import { formatDuration } from "@/lib/format";

/** Sliding past a frame doesn't load it. Only resting on it does. */
const PREVIEW_DELAY_MS = 300;

export function ThumbPicker({
  videoId,
  frames,
  savedOffset,
}: {
  videoId: string;
  /** Signed on the server. */
  frames: { offset: number; url: string }[];
  savedOffset: number;
}) {
  const savedIndex = Math.max(
    0,
    frames.findIndex((f) => f.offset === savedOffset),
  );
  const [index, setIndex] = useState(savedIndex);
  const [previewIndex, setPreviewIndex] = useState(savedIndex);
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();

  useEffect(() => {
    const timer = setTimeout(() => setPreviewIndex(index), PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [index]);

  const chosen = frames[index];
  const isSaved = chosen.offset === savedOffset;

  function save() {
    setError(undefined);
    startSaving(async () => {
      try {
        setError((await saveThumbnail(videoId, chosen.offset)).error);
      } catch {
        setError("The connection was lost. Try again.");
      }
    });
  }

  return (
    <div>
      <Thumbnail
        src={frames[previewIndex].url}
        alt={`Frame at ${formatDuration(frames[previewIndex].offset)}`}
      />
      {frames.length > 1 ? (
        <>
          <label className="mt-4 block text-sm font-medium" htmlFor="thumb-frame">
            Thumbnail frame
          </label>
          <input
            id="thumb-frame"
            type="range"
            min={0}
            max={frames.length - 1}
            step={1}
            value={index}
            onChange={(event) => setIndex(Number(event.target.value))}
            aria-valuetext={formatDuration(chosen.offset)}
            className="mt-2 block w-full cursor-pointer accent-accent"
          />
          <div className="mt-2 flex items-center justify-between gap-4">
            <span className="text-sm tabular-nums text-muted">
              {formatDuration(chosen.offset)}
            </span>
            <button
              type="button"
              onClick={save}
              disabled={isSaved || isSaving}
              className="cursor-pointer rounded-full bg-raised px-4 py-2 text-sm font-semibold hover:bg-line disabled:cursor-default disabled:text-muted disabled:hover:bg-raised"
            >
              {isSaving ? "Saving…" : isSaved ? "Current thumbnail" : "Save thumbnail"}
            </button>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted">
          This video is still being prepared. Reload in a minute to pick another
          frame.
        </p>
      )}
      <p role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">
        {error}
      </p>
    </div>
  );
}
