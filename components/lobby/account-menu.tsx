"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";

import { SignOutMenuItem } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import { isCatalogMapEnabled } from "@/lib/map/access";

export function AccountMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const showMap = isCatalogMapEnabled();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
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
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        onClick={() => setOpen((value) => !value)}
      >
        <Menu />
      </Button>
      {open ? (
        <div
          role="menu"
          className="mt-1 min-w-36 overflow-hidden rounded-md border border-amber/40 bg-hud shadow-[0_8px_40px_rgb(0_0_0_/_.55)]"
        >
          {showMap ? (
            <Link
              href="/map"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
              onClick={() => setOpen(false)}
            >
              Map
            </Link>
          ) : null}
          <SignOutMenuItem divider={showMap} />
        </div>
      ) : null}
    </div>
  );
}
