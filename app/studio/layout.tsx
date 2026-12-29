import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { requireUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "Studio | CloneTube" };

export default async function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUserId();

  return <SiteShell>{children}</SiteShell>;
}
