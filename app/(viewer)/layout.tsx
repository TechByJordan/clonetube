import { SiteShell } from "@/components/site-shell";

export default function ViewerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SiteShell>{children}</SiteShell>;
}
