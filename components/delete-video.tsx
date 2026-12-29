"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteVideo } from "@/lib/actions/videos";

const button =
  "cursor-pointer rounded-full px-4 py-2 text-sm font-semibold disabled:cursor-default disabled:opacity-60";

export function DeleteVideo({ videoId, title }: { videoId: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [isDeleting, startDeleting] = useTransition();

  function confirm() {
    setError(undefined);
    startDeleting(async () => {
      try {
        const result = await deleteVideo(videoId);
        setError(result?.error);
      } catch (error) {
        // On success the server redirects to the studio, which arrives as an error.
        unstable_rethrow(error);
        setError("The connection was lost. Try again.");
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(undefined);
          dialog.current?.showModal();
        }}
        className={`${button} border border-danger/60 text-danger hover:bg-raised`}
      >
        Delete video
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        aria-describedby="delete-text"
        onCancel={(event) => {
          if (isDeleting) event.preventDefault();
        }}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-surface p-6 text-ink backdrop:bg-canvas/80"
      >
        <h2 id="delete-title" className="text-lg font-bold">
          Delete this video?
        </h2>
        <p id="delete-text" className="mt-2 text-muted">
          <strong className="break-words font-semibold text-ink">{title}</strong> and its
          video file will be deleted for good. You can&apos;t undo this.
        </p>
        <p role="alert" className="mt-3 text-sm font-medium text-danger empty:hidden">
          {error}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            disabled={isDeleting}
            onClick={() => dialog.current?.close()}
            className={`${button} hover:bg-raised`}
          >
            Keep video
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={confirm}
            className={`${button} bg-danger text-canvas`}
          >
            {isDeleting ? "Deleting…" : "Delete video"}
          </button>
        </div>
      </dialog>
    </>
  );
}
