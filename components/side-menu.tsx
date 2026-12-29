import { MenuLinks } from "@/components/menu-links";

/** The left menu. Icons with small labels on tablets, wider on desktops, and a drawer on phones. */
export function SideMenu({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <nav
      aria-label="Main"
      className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-20 shrink-0 overflow-y-auto px-2 py-3 md:block min-[1400px]:w-52 min-[1400px]:px-3"
    >
      <MenuLinks isSignedIn={isSignedIn} />
    </nav>
  );
}
