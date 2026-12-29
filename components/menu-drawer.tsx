"use client";

import { useRef } from "react";
import { Logo } from "@/components/logo";
import { MenuLinks } from "@/components/menu-links";

const iconButton =
  "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-raised";

/** The left menu on phones: a button that opens it over the page. */
export function MenuDrawer({ showStudio }: { showStudio: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={`${iconButton} md:hidden`}
      >
        <MenuIcon />
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        // The panel fills the dialog, so a click on the dialog itself is on the backdrop.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        // Not hidden on wide screens: if a phone is turned while this is open, it
        // must stay visible so it can be closed.
        className="m-0 h-dvh max-h-none w-60 max-w-[80vw] bg-surface text-ink backdrop:bg-black/60"
      >
        <div className="h-full px-3">
          <div className="flex h-14 items-center gap-1">
            <button type="button" aria-label="Close menu" onClick={close} className={iconButton}>
              <MenuIcon />
            </button>
            <Logo onNavigate={close} />
          </div>
          <nav aria-label="Main" className="mt-2">
            <MenuLinks inDrawer showStudio={showStudio} onNavigate={close} />
          </nav>
        </div>
      </dialog>
    </>
  );
}

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
