import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { AccountMenu } from "@/components/lobby/account-menu";
import { StatusLine } from "@/components/lobby/lobby-shell";
import { cn } from "@/lib/utils";

const panelImage = {
  practice: "/practice.jpg",
  versus: "/versus.png",
} as const;

export function HomeFrame({
  status,
  statusTone = "muted",
  plain = false,
  children,
}: {
  status?: ReactNode;
  statusTone?: "muted" | "danger";
  plain?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col px-4 pt-16 pb-20 sm:px-6">
      <AccountMenu />
      <h1 className="sr-only">Hyrule Guessr</h1>
      {status ? (
        <div className="flex justify-center">
          <StatusLine tone={statusTone}>{status}</StatusLine>
        </div>
      ) : null}
      <div
        className={cn(
          "mx-auto flex w-full max-w-5xl",
          status ? "mt-2" : null,
          plain
            ? "justify-center"
            : "flex-1 flex-col gap-3 lg:flex-row lg:gap-4",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function ModePanel({
  title,
  description,
  image,
  href,
  onClick,
  disabled = false,
  pending = false,
  locked = false,
  corner,
}: {
  title: string;
  description?: string;
  image: keyof typeof panelImage;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  pending?: boolean;
  locked?: boolean;
  corner?: ReactNode;
}) {
  const inactive = disabled || locked;
  const className = cn(
    "group relative flex min-h-52 flex-1 flex-col overflow-hidden rounded-xl border border-amber/40 text-left shadow-[0_12px_40px_rgb(0_0_0_/_.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber lg:min-h-[26rem]",
    disabled && "cursor-not-allowed opacity-60",
    locked && "cursor-default",
    !inactive && "cursor-pointer hover:border-amber",
  );
  const body = (
    <>
      <img
        src={panelImage[image]}
        alt=""
        className={cn(
          "pointer-events-none absolute inset-0 size-full object-cover object-center transition-transform duration-500 ease-out motion-reduce:transition-none",
          !inactive &&
            "group-hover:scale-105 motion-reduce:group-hover:scale-100",
        )}
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate/80 via-slate/20 to-slate/85"
        aria-hidden
      />
      <div className="relative flex flex-1 flex-col justify-between p-5 sm:p-6">
        <h2 className="font-heading text-3xl leading-none drop-shadow-[0_2px_12px_rgb(0_0_0_/_0.65)] lg:text-4xl">
          {title}
        </h2>
        {description ? (
          <p className="text-sm drop-shadow-[0_1px_8px_rgb(0_0_0_/_0.8)]">
            {description}
          </p>
        ) : null}
      </div>
      {pending ? (
        <div className="absolute inset-0 flex items-center justify-center" role="status">
          <Loader2 className="size-6 animate-spin text-amber" aria-hidden />
          <span className="sr-only">Starting</span>
        </div>
      ) : null}
    </>
  );

  if (!corner) {
    if (href && !inactive) {
      return (
        <Link href={href} className={className}>
          {body}
        </Link>
      );
    }
    return (
      <button
        type="button"
        className={className}
        disabled={inactive}
        onClick={onClick}
      >
        {body}
      </button>
    );
  }

  return (
    <div className={className}>
      {body}
      {href && !inactive ? (
        <Link href={href} className="absolute inset-0" aria-label={title} />
      ) : (
        <button
          type="button"
          className="absolute inset-0"
          disabled={inactive}
          aria-label={title}
          onClick={onClick}
        />
      )}
      <div className="absolute top-3 right-3 z-20 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-90">
        {corner}
      </div>
    </div>
  );
}
