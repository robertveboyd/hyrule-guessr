"use client";

import { useActionState, useEffect, useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authenticate, type SignInState } from "@/lib/auth/actions/sign-in";
import { type SignInValues } from "@/lib/auth/schema";
import { postSessionReplaced } from "@/lib/auth/session-channel";
import { writeSessionId } from "@/lib/auth/session-storage";
import { updateField } from "@/lib/forms/update-field";
import { cn } from "@/lib/utils";

const panelWidthClassName = "w-full max-w-md";

const initialState: SignInState = { message: null };

function revealPanel(setPresent: (present: boolean) => void, setOpen: (open: boolean) => void) {
  setPresent(true);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => setOpen(true));
  });
}

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, pending] = useActionState(authenticate, initialState);
  const [fields, setFields] = useState<SignInValues>({
    email: "",
    password: "",
  });
  const [open, setOpen] = useState(false);
  const [present, setPresent] = useState(false);

  const signingIn = pending || Boolean(state.sessionId);
  const failed = Boolean(
    state.message || state.errors?.email || state.errors?.password,
  );

  useEffect(() => {
    if (failed) revealPanel(setPresent, setOpen);
  }, [failed]);

  useEffect(() => {
    if (!state.sessionId) return;

    writeSessionId(state.sessionId);
    postSessionReplaced(state.sessionId);
    window.location.assign(state.redirectTo ?? "/");
  }, [state.sessionId, state.redirectTo]);

  return (
    <div className="relative flex min-h-svh flex-1 flex-col overflow-hidden">
      <img
        src="/cover.avif"
        alt=""
        className="login-cover pointer-events-none absolute inset-0 size-full object-cover"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate/75 via-slate/20 to-slate/80"
        aria-hidden
      />
      <div className="relative flex flex-1 flex-col items-center px-6 pt-[12vh] text-center">
        <h1 className="font-heading text-5xl leading-none text-foreground drop-shadow-[0_2px_16px_rgb(0_0_0_/_0.65)] sm:text-7xl">
          Hyrule Guessr
        </h1>
      </div>

      <div
        className="absolute inset-x-0 bottom-6 z-10 px-4"
        inert={open ? true : undefined}
      >
        <Button
          type="button"
          className={cn("mx-auto flex h-12 rounded-full text-base", panelWidthClassName)}
          onClick={() => revealPanel(setPresent, setOpen)}
        >
          Play
        </Button>
      </div>

      {present ? (
        <form
          action={formAction}
          noValidate
          inert={open ? undefined : true}
          onTransitionEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.propertyName !== "transform") return;
            if (!open) setPresent(false);
          }}
          className={cn(
            "absolute inset-x-0 bottom-0 z-20 mx-auto rounded-t-2xl border border-amber/40 bg-hud px-6 pt-6 pb-8 shadow-[0_-12px_40px_rgb(0_0_0_/_.45)] transition-transform duration-300 ease-out motion-reduce:transition-none",
            panelWidthClassName,
            open ? "translate-y-0" : "pointer-events-none translate-y-full",
          )}
        >
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <button
            type="button"
            className="absolute top-3 right-3 text-muted-foreground hover:text-foreground disabled:opacity-50"
            aria-label="Close"
            disabled={signingIn}
            onClick={() => {
              if (signingIn) return;
              setOpen(false);
              if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                setPresent(false);
              }
            }}
          >
            <X className="size-4" />
          </button>
          <h2 className="text-center font-heading text-2xl">Sign in</h2>
          <FieldGroup className="mt-6">
            <Field data-invalid={!!state.errors?.email || undefined}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                autoFocus
                disabled={signingIn}
                value={fields.email}
                onChange={updateField(setFields, "email")}
                aria-invalid={!!state.errors?.email || undefined}
              />
              <FieldError>{state.errors?.email?.[0]}</FieldError>
            </Field>
            <Field data-invalid={!!state.errors?.password || undefined}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                disabled={signingIn}
                value={fields.password}
                onChange={updateField(setFields, "password")}
                aria-invalid={!!state.errors?.password || undefined}
              />
              <FieldError>{state.errors?.password?.[0]}</FieldError>
            </Field>
            {state.message ? <FieldError>{state.message}</FieldError> : null}
          </FieldGroup>
          <Button
            type="submit"
            className="mt-6 w-full"
            disabled={signingIn}
          >
            {signingIn ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
