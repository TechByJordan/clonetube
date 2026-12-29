import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { MenuDrawer } from "@/components/menu-drawer";
import { SearchBar } from "@/components/search-bar";
import { signOut } from "@/lib/actions/auth";
import { canCreate, getCurrentChannel, getUserId } from "@/lib/auth";

export async function SiteHeader() {
  const userId = await getUserId();
  const channel = await getCurrentChannel();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 bg-canvas px-3 sm:gap-4 sm:px-6">
      <div className="flex shrink-0 items-center gap-1 lg:w-52">
        <MenuDrawer showStudio={await canCreate()} />
        <Logo />
      </div>
      <Suspense fallback={<div className="flex-1" />}>
        <SearchBar />
      </Suspense>
      <div className="flex shrink-0 items-center justify-end gap-1 lg:w-52">
        {channel && (
          <span className="hidden min-w-0 truncate px-2 text-sm font-medium lg:block">
            {channel.channel_name}
          </span>
        )}
        {userId ? (
          <form action={signOut} className="shrink-0">
            <button
              type="submit"
              className="cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-muted hover:bg-raised hover:text-ink"
            >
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
      </div>
    </header>
  );
}
