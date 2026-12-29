/** Shared by the browser and the server. */

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;

/**
 * The quality levels every video streams in. The server signs a stream only
 * with exactly these. Adding one costs ImageKit video units for every video.
 */
export const STREAM_QUALITIES = [360, 720];

const FRAME_COUNT = 5;

/**
 * The frames a creator can pick as a thumbnail, in seconds from the start.
 * Kept few on purpose: each one costs ImageKit video units the first time it
 * is shown. The end is left out because there may be no frame there.
 */
export function thumbnailFrames(durationSeconds: number | null): number[] {
  if (!durationSeconds) return [0];
  const frames = Array.from(
    { length: FRAME_COUNT },
    (_, i) => Math.floor(((durationSeconds * i) / FRAME_COUNT) * 10) / 10,
  );
  return [...new Set(frames)];
}
