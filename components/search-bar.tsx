"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { TITLE_MAX } from "@/lib/video-rules";

/** Always open from tablet size up. On phones a button opens it over the top bar. */
export function SearchBar() {
  // Only the results page uses "q", so other pages show an empty box.
  const query = useSearchParams().get("q") ?? "";
  const [isOpen, setIsOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);

  function open() {
    // The box must be on screen before it can take focus.
    flushSync(() => setIsOpen(true));
    input.current?.focus();
  }

  function close() {
    flushSync(() => setIsOpen(false));
    openButton.current?.focus();
  }

  return (
    <>
      <button
        ref={openButton}
        type="button"
        aria-label="Open search"
        onClick={open}
        className="ml-auto grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-raised sm:hidden"
      >
        <SearchIcon />
      </button>
      <Form
        action="/search"
        role="search"
        onSubmit={() => {
          input.current?.blur();
          setIsOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && isOpen) close();
        }}
        className={`${
          isOpen ? "absolute inset-0 z-10 flex bg-canvas px-3" : "hidden"
        } items-center sm:static sm:mx-auto sm:flex sm:w-full sm:max-w-xl sm:min-w-0 sm:px-0`}
      >
        <button
          type="button"
          aria-label="Close search"
          onClick={close}
          className="mr-1 grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-raised sm:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <input
          // A new search, or the Back button, puts the current words in the box.
          key={query}
          ref={input}
          type="search"
          name="q"
          defaultValue={query}
          maxLength={TITLE_MAX}
          placeholder="Search"
          aria-label="Search videos by title"
          className="h-10 min-w-0 flex-1 rounded-l-full border border-r-0 border-line bg-surface px-4 text-base text-ink placeholder:text-muted focus-visible:-outline-offset-2"
        />
        <button
          type="submit"
          aria-label="Search"
          className="grid h-10 w-14 shrink-0 cursor-pointer place-items-center rounded-r-full border border-line bg-raised hover:bg-line"
        >
          <SearchIcon />
        </button>
      </Form>
    </>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}
