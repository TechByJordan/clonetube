/** Shared by the browser and the server. */

const VIDEO_EXTENSIONS = ["mp4", "mov", "webm", "m4v"];

/** For the file picker. */
export const ACCEPTED_FILES = VIDEO_EXTENSIONS.map((e) => `.${e}`).join(",");

/** ImageKit's video upload limit on the free plan. */
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

/** "Holiday.MP4" -> "mp4", or null when it isn't a video type we accept. */
export function videoExtension(fileName: string): string | null {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return VIDEO_EXTENSIONS.includes(extension) ? extension : null;
}
