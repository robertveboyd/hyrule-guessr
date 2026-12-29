"use client";

import { useEffect, useId, useRef } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PRACTICE_SEED_CANCEL,
  PRACTICE_SEED_START,
  PRACTICE_SEED_TITLE,
} from "@/lib/practice/copy";

export function PracticeSeedModal({
  open,
  value,
  error,
  pending,
  onChange,
  onClose,
  onSubmit,
}: {
  open: boolean;
  value: string;
  error: string | null;
  pending: boolean;
  onChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pending, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate/70"
        aria-label={PRACTICE_SEED_CANCEL}
        disabled={pending}
        onClick={onClose}
      />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-sm rounded-xl border border-amber/40 bg-hud p-5 shadow-[0_12px_40px_rgb(0_0_0_/_.55)]"
        onSubmit={(event) => {
          event.preventDefault();
          if (!pending) onSubmit();
        }}
      >
        <h2 id={titleId} className="font-heading text-2xl leading-none">
          {PRACTICE_SEED_TITLE}
        </h2>
        <div className="mt-4 flex flex-col gap-2">
          <Input
            ref={inputRef}
            value={value}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            disabled={pending}
            aria-labelledby={titleId}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
          />
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              PRACTICE_SEED_START
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={pending}
            onClick={onClose}
          >
            {PRACTICE_SEED_CANCEL}
          </Button>
        </div>
      </form>
    </div>
  );
}
