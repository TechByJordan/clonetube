import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getUserId } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata: Metadata = {
  title: "Create an account | CloneTube",
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const next = safeNextPath((await searchParams).next);
  if (await getUserId()) redirect(next);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
      <p className="mt-2 text-muted">
        Watch members-only videos. The site&apos;s owner chooses who can publish.
      </p>
      <AuthForm mode="sign-up" next={next} />
      <p className="mt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={`/sign-in?next=${encodeURIComponent(next)}`}
          className="font-medium text-ink underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}
