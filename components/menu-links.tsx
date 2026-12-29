"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HOME = {
  href: "/",
  label: "Home",
  icon: <path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z" />,
};
const STUDIO = {
  href: "/studio",
  label: "Studio",
  icon: (
    <>
      <rect x="3" y="6.5" width="12.5" height="11" rx="2" />
      <path d="m15.5 11 5.5-3v8l-5.5-3" />
    </>
  ),
};

/**
 * The menu's links. In the narrow column the label sits under the icon. In the
 * wide column and the phone menu it sits beside it.
 */
export function MenuLinks({
  showStudio,
  inDrawer = false,
  onNavigate,
}: {
  showStudio: boolean;
  inDrawer?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const layout = inDrawer
    ? "gap-5 px-3 py-2.5 text-sm"
    : "flex-col gap-1 px-1 py-3 text-xs min-[1400px]:flex-row min-[1400px]:gap-5 min-[1400px]:px-3 min-[1400px]:py-2.5 min-[1400px]:text-sm";

  return (
    <ul className="space-y-1">
      {(showStudio ? [HOME, STUDIO] : [HOME]).map(({ href, label, icon }) => {
        const isCurrent =
          pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={isCurrent ? "page" : undefined}
              className={`flex items-center rounded-lg ${layout} ${
                isCurrent ? "bg-raised font-semibold" : "font-medium hover:bg-raised"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className={`size-6 shrink-0 ${isCurrent ? "text-accent" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {icon}
              </svg>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
