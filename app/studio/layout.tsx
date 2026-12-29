import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { requireCreatorId } from "@/lib/auth";

export const metadata: Metadata = { title: "Studio | CloneTube" };

export default async function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireCreatorId();

  return <SiteShell>{children}</SiteShell>;
}
