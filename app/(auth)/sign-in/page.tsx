import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getUserId } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata: Metadata = { title: "Sign in | Private Youtube" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getUserId()) redirect(next);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
      <AuthForm
        mode="sign-in"
        next={next}
        initialError={
          params.error === "link"
            ? "That link has expired or was already used. Try signing in."
            : undefined
        }
      />
      <p className="mt-6 text-sm text-muted">
        New here?{" "}
        <Link
          href={`/sign-up?next=${encodeURIComponent(next)}`}
          className="font-medium text-ink underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}
