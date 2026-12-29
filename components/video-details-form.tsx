"use client";

import { useActionState } from "react";
import { updateDetails, type DetailsState } from "@/lib/actions/videos";
import { DESCRIPTION_MAX, TITLE_MAX } from "@/lib/video-rules";

const fieldStyle =
  "mt-1.5 block w-full rounded-md border border-muted/60 bg-surface px-3 py-2.5 text-ink";

export function VideoDetailsForm({
  videoId,
  title,
  description,
}: {
  videoId: string;
  title: string;
  description: string;
}) {
  const [state, formAction, pending] = useActionState<DetailsState, FormData>(
    updateDetails.bind(null, videoId),
    {},
  );

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={TITLE_MAX}
          defaultValue={state.title ?? title}
          className={fieldStyle}
        />
      </div>
      <div>
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={7}
          maxLength={DESCRIPTION_MAX}
          defaultValue={state.description ?? description}
          className={fieldStyle}
        />
      </div>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong disabled:cursor-default disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save details"}
        </button>
        <p role="status" className="text-sm text-muted">
          {state.saved && !pending && "Saved"}
        </p>
      </div>
      <p role="alert" className="text-sm font-medium text-danger empty:hidden">
        {state.error}
      </p>
    </form>
  );
}
