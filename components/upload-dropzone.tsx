"use client";

import { useEffect, useRef, useState } from "react";
import { ACCEPTED_FILES, MAX_UPLOAD_BYTES, videoExtension } from "@/lib/upload-rules";
import { saveVideo, UploadError, uploadVideo } from "@/lib/upload-video";

const UPLOADS_AT_ONCE = 2;

type Status = "waiting" | "uploading" | "saving" | "done" | "canceled" | "failed";

type Item = {
  id: number;
  file: File;
  status: Status;
  percent: number;
  error?: string;
  /** Set once ImageKit has the file, so a retry only repeats the save. */
  fileId?: string;
  canRetry: boolean;
};

function problemWith(file: File): string | null {
  if (!videoExtension(file.name)) return "Choose an MP4, MOV, M4V or WebM video.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) return "This file is over the 100 MB limit.";
  return null;
}

export function UploadDropzone() {
  const [items, setItems] = useState<Item[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const nextId = useRef(1);
  const controllers = useRef(new Map<number, AbortController>());
  const slots = useRef({ used: 0, queue: [] as (() => void)[] });

  const isBusy = items.some((i) =>
    ["waiting", "uploading", "saving"].includes(i.status),
  );
  useEffect(() => {
    if (!isBusy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isBusy]);

  function update(id: number, changes: Partial<Item>) {
    setItems((all) => all.map((i) => (i.id === id ? { ...i, ...changes } : i)));
  }

  async function takeSlot() {
    const s = slots.current;
    if (s.used < UPLOADS_AT_ONCE) s.used++;
    else await new Promise<void>((resolve) => s.queue.push(resolve));
  }

  function freeSlot() {
    const next = slots.current.queue.shift();
    if (next) next();
    else slots.current.used--;
  }

  async function run({ id, file, fileId }: Item) {
    const controller = new AbortController();
    const { signal } = controller;
    controllers.current.set(id, controller);
    update(id, { status: "waiting", percent: fileId ? 100 : 0, error: undefined });

    await takeSlot();
    try {
      signal.throwIfAborted();
      if (!fileId) {
        update(id, { status: "uploading" });
        fileId = await uploadVideo(file, signal, (percent) => update(id, { percent }));
        // Canceled in the last moment: don't save a row.
        signal.throwIfAborted();
      }
      update(id, { status: "saving", percent: 100, fileId });
      await saveVideo(fileId, file.name);
      update(id, { status: "done" });
    } catch (error) {
      if (signal.aborted) update(id, { status: "canceled" });
      else {
        update(id, {
          status: "failed",
          error:
            error instanceof UploadError ? error.message : "Something went wrong. Try again.",
        });
      }
    } finally {
      controllers.current.delete(id);
      freeSlot();
    }
  }

  function cancel(id: number) {
    controllers.current.get(id)?.abort();
    update(id, { status: "canceled" });
  }

  function addFiles(files: Iterable<File>) {
    const added = Array.from(files, (file): Item => {
      const error = problemWith(file) ?? undefined;
      return {
        id: nextId.current++,
        file,
        status: error ? "failed" : "waiting",
        percent: 0,
        error,
        canRetry: !error,
      };
    });
    setItems((all) => [...added, ...all]);
    added.filter((i) => !i.error).forEach(run);
  }

  return (
    <>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        className={`mt-6 rounded-xl border-2 border-dashed px-6 py-14 text-center ${
          isDragging ? "border-accent bg-raised" : "border-line bg-surface"
        }`}
      >
        <p className="text-lg font-semibold">Drop videos here</p>
        <p className="mt-1 text-sm text-muted">
          MP4, MOV, M4V or WebM, up to 100 MB each. They stay private drafts until
          you publish them.
        </p>
        <label className="mt-5 inline-block cursor-pointer rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
          Choose files
          <input
            type="file"
            multiple
            accept={ACCEPTED_FILES}
            className="sr-only"
            onChange={(event) => {
              addFiles(event.target.files ?? []);
              // Lets the same file be chosen again.
              event.target.value = "";
            }}
          />
        </label>
      </div>

      {items.length > 0 && (
        <ul aria-label="Uploads" className="mt-6 divide-y divide-line">
          {items.map((item) => (
            <UploadRow
              key={item.id}
              item={item}
              onCancel={() => cancel(item.id)}
              onRetry={() => run(item)}
            />
          ))}
        </ul>
      )}
    </>
  );
}

const STATUS_TEXT: Record<Status, string> = {
  waiting: "Waiting",
  uploading: "Uploading",
  saving: "Saving",
  done: "Saved as a draft",
  canceled: "Canceled",
  failed: "Not uploaded",
};

function UploadRow({
  item,
  onCancel,
  onRetry,
}: {
  item: Item;
  onCancel: () => void;
  onRetry: () => void;
}) {
  const { file, status, percent, error } = item;
  const canCancel = status === "waiting" || status === "uploading";
  const canRetry = item.canRetry && (status === "failed" || status === "canceled");
  const button =
    "shrink-0 cursor-pointer rounded-full px-3.5 py-2 text-sm font-medium text-muted hover:bg-raised hover:text-ink";

  return (
    <li className="flex items-center gap-4 py-4">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{file.name}</p>
        {(canCancel || status === "saving") && (
          <progress
            aria-label={`Upload progress for ${file.name}`}
            value={percent}
            max={100}
            className="mt-2 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-line [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-accent"
          />
        )}
        <p className="mt-1 text-sm text-muted">
          <span role="status" className={error ? "text-danger" : undefined}>
            {error ?? STATUS_TEXT[status]}
          </span>
          {status === "uploading" && (
            <span className="tabular-nums"> {Math.floor(percent)}%</span>
          )}
        </p>
      </div>
      {canCancel && (
        <button type="button" onClick={onCancel} aria-label={`Cancel ${file.name}`} className={button}>
          Cancel
        </button>
      )}
      {canRetry && (
        <button type="button" onClick={onRetry} aria-label={`Try ${file.name} again`} className={button}>
          Try again
        </button>
      )}
    </li>
  );
}
