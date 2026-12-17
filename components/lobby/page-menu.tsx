"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PageMenu({
  label,
  onClose,
  panelClassName,
  children,
}: {
  label: string;
  onClose?: () => void;
  panelClassName?: string;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  function close() {
    openRef.current = false;
    setOpen(false);
    onCloseRef.current?.();
  }

  function toggle() {
    if (openRef.current) {
      close();
      return;
    }
    openRef.current = true;
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const dismiss = () => {
      openRef.current = false;
      setOpen(false);
      onCloseRef.current?.();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      dismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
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
        aria-label={label}
        onClick={toggle}
      >
        <Menu />
      </Button>
      {open ? (
        <div
          role="menu"
          className={cn(
            "mt-1 min-w-36 overflow-hidden rounded-md border border-amber/40 bg-hud shadow-[0_8px_40px_rgb(0_0_0_/_.55)]",
            panelClassName,
          )}
        >
          {typeof children === "function" ? children(close) : children}
        </div>
      ) : null}
    </div>
  );
}
