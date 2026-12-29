import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getUserId } from "@/lib/auth";
import { getDemoLogin } from "@/lib/demo-login";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata: Metadata = { title: "Sign in | CloneTube" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getUserId()) redirect(next);
  const demo = getDemoLogin();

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
      {demo && (
        <section
          aria-labelledby="demo-login"
          className="mt-8 rounded-lg bg-surface p-4 text-sm"
        >
          <h2 id="demo-login" className="font-semibold">
            Demo login
          </h2>
          <p className="mt-1 text-muted">
            Anyone can use this account to watch members-only videos. It can&apos;t
            upload or change anything.
          </p>
          <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
            <dt className="text-muted">Email</dt>
            <dd className="select-all break-all font-medium">{demo.email}</dd>
            <dt className="text-muted">Password</dt>
            <dd className="select-all break-all font-medium">{demo.password}</dd>
          </dl>
        </section>
      )}
    </>
  );
}
