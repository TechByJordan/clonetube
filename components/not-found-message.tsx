import Link from "next/link";

/**
 * Every "not found" answer, from mistyped addresses to someone else's draft.
 * It never says which, so nobody can tell that a hidden draft exists.
 */
export function NotFoundMessage() {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 text-muted">
        There&apos;s nothing to see at this address. Check the link, or find something
        else to watch.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
      >
        Browse videos
      </Link>
    </div>
  );
}
