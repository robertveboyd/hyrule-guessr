"use client";

import { useState } from "react";

import { SignOutMenuItem } from "@/components/auth/sign-out-button";
import { PageMenu } from "@/components/lobby/page-menu";

const itemClassName =
  "block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted";

export function LeaveMenu({
  pending,
  onLeave,
  onAbandon,
}: {
  pending: boolean;
  onLeave: () => void;
  onAbandon: () => void;
}) {
  const [confirm, setConfirm] = useState<"abandon" | "signout" | null>(null);

  return (
    <PageMenu
      label="Game menu"
      panelClassName="min-w-44"
      onClose={() => setConfirm(null)}
    >
      {(close) =>
        confirm === "abandon" ? (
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
              className={itemClassName}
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
              className={`${itemClassName} border-t border-amber/20`}
              onClick={() => setConfirm("signout")}
            >
              Sign out
            </button>
          </>
        )
      }
    </PageMenu>
  );
}
