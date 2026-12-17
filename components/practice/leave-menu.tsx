"use client";

import { useEffect, useRef, useState } from "react";
import { Menu } from "lucide-react";

import { SignOutMenuItem } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";

export function LeaveMenu({
  pending,
  onLeave,
  onAbandon,
}: {
  pending: boolean;
  onLeave: () => void;
  onAbandon: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<"abandon" | "signout" | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  function close() {
    setOpen(false);
    setConfirm(null);
  }

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="absolute top-3 left-3 z-30">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        className="border-amber/40 bg-hud text-amber"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Game menu"
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <Menu />
      </Button>
      {open ? (
        <div
          role="menu"
          className="mt-1 min-w-44 overflow-hidden rounded-md border border-amber/40 bg-hud shadow-[0_8px_40px_rgb(0_0_0_/_.55)]"
        >
          {confirm === "abandon" ? (
            <div className="flex flex-col gap-2 px-3 py-2">
              <p className="text-sm">Abandon this run?</p>
              <span className="flex items-center gap-3">
                <button
                  type="button"
                  className="text-sm text-danger disabled:opacity-50"
                  disabled={pending}
                  onClick={() => {
                    close();
                    onAbandon();
                  }}
                >
                  Abandon
                </button>
                <button
                  type="button"
                  className="text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => setConfirm(null)}
                >
                  Cancel
                </button>
              </span>
            </div>
          ) : confirm === "signout" ? (
            <div className="flex flex-col gap-1 px-3 py-2">
              <p className="text-sm">Sign out?</p>
              <span className="flex items-center gap-3 [&_button]:w-auto [&_button]:px-0 [&_button]:py-0">
                <SignOutMenuItem divider={false} />
                <button
                  type="button"
                  className="text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => setConfirm(null)}
                >
                  Cancel
                </button>
              </span>
            </div>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                className="block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => {
                  close();
                  onLeave();
                }}
              >
                Leave
              </button>
              <button
                type="button"
                role="menuitem"
                className="block w-full cursor-pointer px-3 py-2 text-left text-sm text-danger hover:bg-muted"
                onClick={() => setConfirm("abandon")}
              >
                Abandon
              </button>
              <button
                type="button"
                role="menuitem"
                className="block w-full cursor-pointer border-t border-amber/20 px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => setConfirm("signout")}
              >
                Sign out
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
