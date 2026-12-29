import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { requireUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "Studio | Private Youtube" };

export default async function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUserId();

  return (
    <>
      <SiteHeader />
      <main className="px-4 pb-16 pt-8 sm:px-6">{children}</main>
    </>
  );
}
