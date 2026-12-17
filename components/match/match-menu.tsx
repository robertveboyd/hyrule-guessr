"use client";

import { useState } from "react";

import { SignOutMenuItem } from "@/components/auth/sign-out-button";
import { PageMenu } from "@/components/lobby/page-menu";

const itemClassName =
  "block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted";

export function MatchMenu({ onHome }: { onHome: () => void }) {
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  return (
    <PageMenu label="Game menu" onClose={() => setConfirmSignOut(false)}>
      {(close) =>
        confirmSignOut ? (
          <div className="flex flex-col gap-1 px-3 py-2">
            <p className="text-sm">Sign out?</p>
            <span className="flex items-center gap-3 [&_button]:w-auto [&_button]:px-0 [&_button]:py-0">
              <SignOutMenuItem divider={false} />
              <button
                type="button"
                className="text-sm text-muted-foreground hover:text-foreground"
                onClick={() => setConfirmSignOut(false)}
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
                onHome();
              }}
            >
              Leave
            </button>
            <button
              type="button"
              role="menuitem"
              className={`${itemClassName} border-t border-amber/20`}
              onClick={() => setConfirmSignOut(true)}
            >
              Sign out
            </button>
          </>
        )
      }
    </PageMenu>
  );
}
