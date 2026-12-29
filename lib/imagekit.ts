import "server-only";
import { createHmac, randomUUID } from "node:crypto";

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

/**
 * Looks a file up in ImageKit and returns it only if it is a private video
 * directly inside this user's folder. Otherwise returns null, without saying
 * which check failed.
 */
export async function findOwnPrivateVideo(fileId: string, userId: string) {
  const response = await fetch(
    `https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}/details`,
    {
      headers: {
        Authorization: `Basic ${Buffer.from(`${privateKey()}:`).toString("base64")}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (response.status === 400 || response.status === 404) return null;
  if (!response.ok) throw new Error(`ImageKit file lookup failed: ${response.status}`);

  const file = (await response.json()) as FileDetails;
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
    /** Null while ImageKit is still reading the file. */
    durationSeconds:
      typeof file.duration === "number" && file.duration > 0 ? file.duration : null,
  };
}
