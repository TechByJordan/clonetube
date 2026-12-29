import { Logo } from "@/components/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="flex h-14 items-center px-4 sm:px-6">
        <Logo />
      </header>
      <main className="mx-auto w-full max-w-sm px-4 pb-16 pt-12 sm:pt-20">
        {children}
      </main>
    </>
  );
}
