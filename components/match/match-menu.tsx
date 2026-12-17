"use client";

import { SignOutMenuItem } from "@/components/auth/sign-out-button";
import { PageMenu } from "@/components/lobby/page-menu";

const itemClassName =
  "block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted";

export function MatchMenu({ onHome }: { onHome: () => void }) {
  return (
    <PageMenu label="Game menu">
      {(close) => (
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
          <SignOutMenuItem />
        </>
      )}
    </PageMenu>
  );
}
