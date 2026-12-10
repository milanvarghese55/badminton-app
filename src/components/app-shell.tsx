import Link from "next/link";
import { Suspense } from "react";
import { PrimaryNav } from "@/components/primary-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="court-wash flex min-h-full flex-1 flex-col">
      <header className="bg-court text-primary-foreground">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            <ShuttleMark />
            <span className="font-heading text-2xl tracking-tight">Courtbook</span>
          </Link>
          <Suspense fallback={<NavFallback />}>
            <PrimaryNav />
          </Suspense>
        </div>
      </header>
      <div className="h-1 bg-gold" />
      <main id="content" className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}

function NavFallback() {
  return (
    <div aria-hidden="true" className="flex gap-1">
      <span className="h-9 w-24 rounded-lg bg-white/10" />
      <span className="h-9 w-20 rounded-lg bg-white/10" />
    </div>
  );
}

function ShuttleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 text-gold">
      <path
        fill="currentColor"
        d="M12 1.5c1.4 3 2.2 5.6 2.2 8.2a2.2 2.2 0 1 1-4.4 0c0-2.6.8-5.2 2.2-8.2z"
      />
      <path
        fill="currentColor"
        d="M6.2 14.2h11.6l1.3 2.4c.7 1.4-.9 3-3 3.4L12 22.2l-4.1-2.2c-2.1-.4-3.7-2-3-3.4l1.3-2.4z"
      />
    </svg>
  );
}
