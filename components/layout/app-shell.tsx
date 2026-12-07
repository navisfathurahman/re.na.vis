"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { routeTone, toneStyle, useToneVersion } from "@/lib/palette";
import { Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/surface";
import { DataProvider, useData } from "@/lib/data/provider";
import { ProfileMenu } from "./profile-menu";
import { Brand } from "./brand";
import { NavLinks } from "./nav-links";
import { CaptureProvider } from "@/components/capture/capture-provider";
import { ConfirmProvider } from "@/components/ui/confirm";
import { useApplySavedTheme } from "./theme-picker";

function DataGate({ children }: { children: ReactNode }) {
  const { status, error, reload } = useData();

  if (status === "loading") {
    return (
      <div className="space-y-5" role="status" aria-label="Loading your workspace">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-72 max-w-full" />
        <Skeleton className="h-px w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
        <Skeleton className="h-4 w-full max-w-lg" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="max-w-lg rounded-[4px] border border-rust p-5">
        <h2 className="serif text-lg font-medium text-rust">Your workspace could not be loaded</h2>
        <p className="mt-1 text-[13px] text-ink-soft">{error}</p>
        <Button className="mt-4" variant="outline" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}

export function AppShell({ children }: { children: ReactNode }) {
  useApplySavedTheme();
  useToneVersion();
  const path = usePathname() ?? "/";
  return (
    <DataProvider>
      <ConfirmProvider>
      <CaptureProvider>
        {/* the page's colour is set once here, so every part of a page shares one accent */}
        <div className="flex min-h-dvh flex-col" style={toneStyle(routeTone(path))}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[4px] focus:bg-ink focus:px-3 focus:py-2 focus:text-paper">Skip to content</a>
          <header className="sticky top-0 z-40 border-b border-ink bg-paper">
            <div className="mx-auto flex h-14 w-full max-w-[1320px] items-center gap-6 px-4 sm:px-8">
              <Brand />
              <NavLinks variant="bar" />
              <div className="ml-auto">
                <ProfileMenu />
              </div>
            </div>
            <NavLinks variant="strip" />
          </header>

          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1180px] min-w-0 flex-1 px-4 py-8 focus:outline-none sm:px-8 lg:py-12">
            <DataGate>{children}</DataGate>
          </main>

          <footer className="px-4 pb-8 pt-4 text-center text-xs text-ink-faint">
            <div className="ribbon mx-auto mb-3 h-[3px] w-20" aria-hidden />
            <span className="serif tracking-[0.12em] text-ink-soft">RENAVIS</span> · Personal career journal
          </footer>
        </div>
        <Toaster position="bottom-right" toastOptions={{ className: "!border-line !bg-surface !text-ink !text-[13px]" }} />
      </CaptureProvider>
      </ConfirmProvider>
    </DataProvider>
  );
}
