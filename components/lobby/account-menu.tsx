"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SignOutMenuItem } from "@/components/auth/sign-out-button";
import { PageMenu } from "@/components/lobby/page-menu";
import { isCatalogMapEnabled } from "@/lib/map/access";

const itemClassName =
  "block w-full px-3 py-2 text-left text-sm hover:bg-muted";

export function AccountMenu({ showHome = false }: { showHome?: boolean }) {
  const pathname = usePathname();
  const showMap = isCatalogMapEnabled() && pathname !== "/map";
  const home = showHome && pathname !== "/";
  const showSettings = pathname !== "/settings";

  return (
    <PageMenu label="Account menu">
      {(close) => (
        <>
          {home ? (
            <Link
              href="/"
              role="menuitem"
              className={itemClassName}
              onClick={close}
            >
              Home
            </Link>
          ) : null}
          {showMap ? (
            <Link
              href="/map"
              role="menuitem"
              className={itemClassName}
              onClick={close}
            >
              Map
            </Link>
          ) : null}
          {showSettings ? (
            <Link
              href="/settings"
              role="menuitem"
              className={itemClassName}
              onClick={close}
            >
              Avatar
            </Link>
          ) : null}
          <SignOutMenuItem divider={home || showMap || showSettings} />
        </>
      )}
    </PageMenu>
  );
}
