import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { STREAM_QUALITIES } from "@/lib/video-rules";

const UPLOAD_TOKEN_SECONDS = 10 * 60;

function requireEnv(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

const privateKey = () =>
  requireEnv("IMAGEKIT_PRIVATE_KEY", process.env.IMAGEKIT_PRIVATE_KEY);

/** Every video sits directly inside its owner's folder. */
const ownerFolder = (userId: string) => `/videos/${userId}`;

export type UploadTicket = {
  token: string;
  /** Must be sent exactly as they are. ImageKit compares them to the token. */
  fields: Record<string, string>;
};

/**
 * Permission to upload one new private file, for ImageKit's V2 upload API.
 * The token covers every field, so the browser can't change the folder, the
 * name, the privacy setting or the overwrite setting.
 */
export function createUploadTicket(userId: string, extension: string): UploadTicket {
  const fields = {
    fileName: `${randomUUID()}.${extension}`,
    folder: ownerFolder(userId),
    isPrivateFile: "true",
    useUniqueFileName: "false",
    overwriteFile: "false",
  };

  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const header = encode({
    alg: "HS256",
    typ: "JWT",
    kid: requireEnv(
      "NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY",
      process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY,
    ),
  });
  const payload = encode({ ...fields, iat: now, exp: now + UPLOAD_TOKEN_SECONDS });
  const signature = createHmac("sha256", privateKey())
    .update(`${header}.${payload}`)
    .digest("base64url");

  return { token: `${header}.${payload}.${signature}`, fields };
}

type FileDetails = {
  fileId: string;
  type: string;
  filePath: string;
  isPrivateFile: boolean;
  mime?: string;
  duration?: number;
};

function callFilesApi(path: string, method: "GET" | "DELETE") {
  return fetch(`https://api.imagekit.io/v1/files/${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${privateKey()}:`).toString("base64")}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
}

/** Null only when ImageKit has no such file. Any other problem throws. */
async function getFile(fileId: string): Promise<FileDetails | null> {
  // Not an ImageKit id, so there can't be a file behind it.
  if (!/^[0-9a-f]{24}$/.test(fileId)) return null;

  const response = await callFilesApi(`${fileId}/details`, "GET");
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`ImageKit file lookup failed: ${response.status}`);
  return (await response.json()) as FileDetails;
}

/** Null while ImageKit is still reading the file. */
const durationOf = (file: FileDetails) =>
  typeof file.duration === "number" && file.duration > 0 ? file.duration : null;

type StoredVideo = { ik_file_id: string; ik_path: string };

/**
 * Looks a saved video's file up by id and checks that it is the file at that
 * video's path. Always do this before reading its details or deleting it.
 */
async function matchFile(video: StoredVideo) {
  const file = await getFile(video.ik_file_id);
  if (!file) return { status: "missing" } as const;
  if (file.type !== "file" || file.filePath !== video.ik_path) {
    return { status: "mismatch" } as const;
  }
  return { status: "match", file } as const;
}

/** The video's length in seconds, or null when ImageKit can't say. */
export async function fetchDuration(video: StoredVideo): Promise<number | null> {
  const found = await matchFile(video);
  return found.status === "match" ? durationOf(found.file) : null;
}

/**
 * Deletes a saved video's file. "gone" also covers a file that was already
 * deleted, so this is safe to repeat. On "mismatch" nothing is deleted.
 */
export async function deleteVideoFile(video: StoredVideo): Promise<"gone" | "mismatch"> {
  const found = await matchFile(video);
  if (found.status === "missing") return "gone";
  if (found.status === "mismatch") return "mismatch";

  const response = await callFilesApi(found.file.fileId, "DELETE");
  if (!response.ok && response.status !== 404) {
    throw new Error(`ImageKit file delete failed: ${response.status}`);
  }
  return "gone";
}

/** The video's length plus 30 minutes, up to 6 hours. One hour if unknown. */
function linkSeconds(durationSeconds: number | null): number {
  if (durationSeconds === null) return 60 * 60;
  return Math.min(Math.ceil(durationSeconds) + 30 * 60, 6 * 60 * 60);
}

type DeliveredVideo = { ik_path: string; duration_seconds: number | null };

const endpoint = () =>
  `https://ik.imagekit.io/${requireEnv(
    "NEXT_PUBLIC_IMAGEKIT_ID",
    process.env.NEXT_PUBLIC_IMAGEKIT_ID,
  )}/`;

/** The original file's address. Never sign this one. */
const fileAddress = (video: DeliveredVideo) =>
  endpoint() + encodeURI(video.ik_path.slice(1));

/**
 * Signs an address built by this file. Never pass in one that came from a
 * browser. The address must already have a query string.
 */
function sign(address: string, video: DeliveredVideo): string {
  const expires = Math.floor(Date.now() / 1000) + linkSeconds(video.duration_seconds);
  const signature = createHmac("sha1", privateKey())
    .update(address.slice(endpoint().length) + expires)
    .digest("hex");
  return `${address}&ik-t=${expires}&ik-s=${signature}`;
}

const THUMBNAIL_WIDTH = 640;

/**
 * One frame of the video. Each new combination of frame and width costs
 * ImageKit video units the first time it is opened, so use this one width
 * everywhere.
 */
const thumbAddress = (video: DeliveredVideo, offsetSeconds: number) =>
  `${fileAddress(video)}/ik-thumbnail.jpg?tr=so-${offsetSeconds},w-${THUMBNAIL_WIDTH}`;

/** A signed link to one frame of the video. */
export function thumbUrl(video: DeliveredVideo, offsetSeconds: number): string {
  return sign(thumbAddress(video, offsetSeconds), video);
}

type PlayableVideo = DeliveredVideo & { thumb_offset_seconds: number };

/**
 * What the player starts from. Neither address works until /api/sign signs it.
 * The poster is the thumbnail we already have, so it costs no video units.
 */
export function playerSource(video: PlayableVideo) {
  return {
    src: fileAddress(video),
    poster: thumbAddress(video, video.thumb_offset_seconds),
  };
}

/** For comparing addresses. Drops the signature, because the player adds to signed ones. */
function withoutSignature(address: string): string | null {
  const url = URL.parse(address);
  if (!url) return null;
  url.searchParams.delete("ik-t");
  url.searchParams.delete("ik-s");
  return `${url.origin}${url.pathname}?${url.searchParams}`;
}

/**
 * Signs what the player asked for, or returns null if it isn't one of the three
 * addresses this video needs. The caller must check permission first.
 *
 * The request only picks from the list. What gets signed is always our own
 * address, built from the database.
 */
export function signPlayerAddress(video: PlayableVideo, requested: string): string | null {
  const stream = `${fileAddress(video)}/ik-master.m3u8`;
  const quality = `?tr=sr-${STREAM_QUALITIES.join("_")}`;
  const allowed = [
    stream + quality,
    // Hover previews, in the form the player asks for them.
    `${stream}/ik-seek-thumbnail-track.vtt${quality}`,
    thumbAddress(video, video.thumb_offset_seconds),
  ];

  const wanted = withoutSignature(requested);
  const match = allowed.find((address) => withoutSignature(address) === wanted);
  return match ? sign(match, video) : null;
}

/** When the first of these signed links expires, for <RefreshLinks>. */
export function firstExpiry(urls: string[]) {
  const expiresAt = Math.min(
    ...urls.map((url) => Number(new URL(url).searchParams.get("ik-t"))),
  );
  return { expiresAt, secondsLeft: expiresAt - Math.floor(Date.now() / 1000) };
}

/**
 * Looks a file up in ImageKit and returns it only if it is a private video
 * directly inside this user's folder. Otherwise returns null, without saying
 * which check failed.
 */
export async function findOwnPrivateVideo(fileId: string, userId: string) {
  const file = await getFile(fileId);
  if (!file) return null;

  const folder = `${ownerFolder(userId)}/`;
  const isOwnPrivateVideo =
    file.type === "file" &&
    file.isPrivateFile === true &&
    file.mime?.startsWith("video/") === true &&
    file.filePath.startsWith(folder) &&
    !file.filePath.slice(folder.length).includes("/");
  if (!isOwnPrivateVideo) return null;

  return {
    fileId: file.fileId,
    path: file.filePath,
    durationSeconds: durationOf(file),
  };
}
