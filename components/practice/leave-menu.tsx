"use client";

import { SignOutMenuItem } from "@/components/auth/sign-out-button";
import { PageMenu } from "@/components/lobby/page-menu";

const itemClassName =
  "block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50";

export function LeaveMenu({
  pending,
  onLeave,
}: {
  pending: boolean;
  onLeave: () => void;
}) {
  return (
    <PageMenu label="Game menu">
      {(close) => (
        <>
          <button
            type="button"
            role="menuitem"
            className={itemClassName}
            disabled={pending}
            onClick={() => {
              close();
              onLeave();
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
