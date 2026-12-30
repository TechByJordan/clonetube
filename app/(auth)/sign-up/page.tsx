import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata: Metadata = {
  title: "New sign-ups are turned off | CloneTube",
};

/** Only a notice. Supabase's own setting is what refuses new accounts. */
export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const next = safeNextPath((await searchParams).next);
  if (await getUserId()) redirect(next);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">New sign-ups are turned off</h1>
      <p className="mt-2 text-muted">
        You can&apos;t create an account right now. If you already have one, sign in to
        watch members-only videos.
      </p>
      <Link
        href={`/sign-in?next=${encodeURIComponent(next)}`}
        className="mt-6 inline-block rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
      >
        Go to sign in
      </Link>
    </>
  );
}
