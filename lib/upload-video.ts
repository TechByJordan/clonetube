import type { UploadTicket } from "@/lib/imagekit";

const UPLOAD_URL = "https://upload.imagekit.io/api/v2/files/upload";

/** An error whose message can be shown to the user. */
export class UploadError extends Error {}

async function postJson<T>(url: string, body: object, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new UploadError("The connection was lost. Try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new UploadError(data?.error ?? "Something went wrong. Try again.");
  }
  return data as T;
}

/** Sends the file straight to ImageKit. Resolves with its ImageKit file id. */
export async function uploadVideo(
  file: File,
  signal: AbortSignal,
  onProgress: (percent: number) => void,
): Promise<string> {
  const { token, fields } = await postJson<UploadTicket>(
    "/api/upload-auth",
    { fileName: file.name },
    signal,
  );

  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  form.set("token", token);
  form.set("file", file);

  // fetch() can't report upload progress.
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    signal.addEventListener("abort", abort, { once: true });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress((event.loaded / event.total) * 100);
    };
    xhr.onload = () => {
      const fileId = xhr.status === 200 ? xhr.response?.fileId : null;
      if (typeof fileId === "string") resolve(fileId);
      else reject(new UploadError("ImageKit didn't accept the upload. Try again."));
    };
    xhr.onerror = () =>
      reject(new UploadError("The connection was lost. Try again."));
    xhr.onabort = () => reject(new DOMException("Upload canceled", "AbortError"));
    xhr.onloadend = () => signal.removeEventListener("abort", abort);

    xhr.open("POST", UPLOAD_URL);
    xhr.responseType = "json";
    if (signal.aborted) return reject(new DOMException("Upload canceled", "AbortError"));
    xhr.send(form);
  });
}

/** Asks our server to check the uploaded file and save it as a draft. */
export async function saveVideo(fileId: string, title: string): Promise<void> {
  await postJson("/api/videos/finalize", { fileId, title });
}
