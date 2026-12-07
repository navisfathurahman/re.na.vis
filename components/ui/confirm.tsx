"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

/**
 * In-page replacement for window.confirm(). Browsers block native confirm boxes inside hosted
 * pages (iframes), which made every Delete button silently do nothing.
 */
export type ConfirmOptions = { title: string; body?: string; confirmLabel?: string; danger?: boolean };
type Ask = (o: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Ask>(async () => false);
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const ask = useCallback<Ask>(
    (o) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOpts(o);
      }),
    [],
  );

  const settle = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Dialog open={!!opts} onOpenChange={(open) => { if (!open) settle(false); }}>
        {opts ? (
          <DialogContent title={opts.title} description={opts.body} className="max-w-sm">
            <div className="flex justify-end gap-2 px-5 py-4">
              <Button variant="outline" onClick={() => settle(false)}>Cancel</Button>
              <Button autoFocus variant={opts.danger === false ? "primary" : "danger"} onClick={() => settle(true)}>{opts.confirmLabel ?? "Delete"}</Button>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </ConfirmContext.Provider>
  );
}
