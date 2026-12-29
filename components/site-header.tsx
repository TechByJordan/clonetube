import Link from "next/link";
import { Logo } from "@/components/logo";
import { signOut } from "@/lib/actions/auth";
import { getCurrentChannel, getUserId } from "@/lib/auth";

const quietButton =
  "rounded-full px-3.5 py-2 text-sm font-medium text-muted hover:bg-raised hover:text-ink";

export async function SiteHeader() {
  const userId = await getUserId();
  const channel = await getCurrentChannel();

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-canvas">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="flex min-w-0 items-center gap-1 sm:gap-2">
          {channel && (
            <span className="hidden max-w-48 truncate px-2 text-sm font-medium sm:block">
              {channel.channel_name}
            </span>
          )}
          <Link href="/studio" className={quietButton}>
            Studio
          </Link>
          {userId ? (
            <form action={signOut}>
              <button type="submit" className={`${quietButton} cursor-pointer whitespace-nowrap`}>
                Sign out
              </button>
            </form>
          ) : (
            <Link
              href="/sign-in"
              className="whitespace-nowrap rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-strong"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
