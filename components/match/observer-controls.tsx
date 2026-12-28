"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ObserversOpenSwitch } from "@/components/match/observers-open-switch";
import { openSeatInviteHint } from "@/lib/match/copy";
import type { MatchLobbyDto } from "@/lib/match/types";
import { cn } from "@/lib/utils";

export function ObserverControls({
  canHost,
  youRole,
  observersOpen,
  watchers,
  friends,
  pending,
  openPending,
  removePending,
  onInvite,
  onSetObserversOpen,
  onRemove,
}: {
  canHost: boolean;
  youRole: MatchLobbyDto["youRole"];
  observersOpen: boolean;
  watchers: MatchLobbyDto["invites"];
  friends: MatchLobbyDto["friends"];
  pending: boolean;
  openPending: boolean;
  removePending: (userId: string) => boolean;
  onInvite: (friendId: string) => void;
  onSetObserversOpen: (open: boolean) => void;
  onRemove: (userId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const watchInviteable = friends.filter(
    (friend) => friend.online && !friend.busy,
  );
  const canAdd = canHost && watchInviteable.length > 0;
  const only = canAdd && watchInviteable.length === 1 ? watchInviteable[0] : null;
  const hint =
    canHost && !canAdd
      ? openSeatInviteHint({
          hasFriends: friends.length > 0,
          freeOnline: false,
          onlineBusy: friends.some((friend) => friend.online && friend.busy),
        })
      : null;
  const watchingCount = watchers.filter(
    (watcher) => watcher.status === "accepted",
  ).length;
  const countLabel =
    watchingCount === 0
      ? "No observers"
      : watchingCount === 1
        ? "1 observer"
        : `${watchingCount} observers`;
  const EyeIcon = observersOpen ? Eye : EyeOff;

  useEffect(() => {
    if (!open) return;
    const dismiss = () => {
      setOpen(false);
      setAdding(false);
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
    <div ref={rootRef} className="absolute top-3 right-3 z-30">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        className="relative"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={
          youRole === "spectator"
            ? `Watching · ${countLabel}`
            : observersOpen
              ? `Observers open · ${countLabel}`
              : `Observers closed · ${countLabel}`
        }
        onClick={() => {
          setOpen((value) => !value);
          setAdding(false);
        }}
      >
        <EyeIcon />
        {watchingCount > 0 ? (
          <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-amber text-[0.65rem] leading-none text-slate">
            {watchingCount}
          </span>
        ) : null}
      </Button>
      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-30 mt-1 w-56 overflow-hidden rounded-md border border-amber/40 bg-hud shadow-[0_8px_40px_rgb(0_0_0_/_.55)]"
        >
          {canHost ? (
            <ObserversOpenSwitch
              checked={observersOpen}
              disabled={openPending}
              onCheckedChange={onSetObserversOpen}
            />
          ) : null}
          {watchers.length > 0 ? (
            <div className={cn(canHost ? "border-t border-amber/20" : null)}>
              {watchers.map((watcher) => (
                <div
                  key={watcher.userId}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <span className="min-w-0 truncate text-sm">
                    {watcher.username}
                    {watcher.status === "pending" ? (
                      <span className="text-muted-foreground"> · invited</span>
                    ) : null}
                  </span>
                  {canHost ? (
                    <button
                      type="button"
                      className="shrink-0 cursor-pointer text-sm text-danger disabled:opacity-50"
                      disabled={removePending(watcher.userId)}
                      onClick={() => onRemove(watcher.userId)}
                    >
                      {watcher.status === "pending" ? "Cancel" : "Remove"}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : canHost ? null : (
            <p className="px-3 py-2 text-sm text-muted-foreground">No observers</p>
          )}
          {canHost ? (
            <div className="border-t border-amber/20">
              {adding && canAdd && !only ? (
                <div className="max-h-44 overflow-y-auto py-1">
                  {watchInviteable.map((friend) => (
                    <button
                      key={friend.id}
                      type="button"
                      role="menuitem"
                      className="block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                      disabled={pending}
                      onClick={() => {
                        setAdding(false);
                        onInvite(friend.id);
                      }}
                    >
                      {friend.username}
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                  disabled={pending || !canAdd}
                  onClick={() => {
                    if (only) {
                      onInvite(only.id);
                      return;
                    }
                    setAdding(true);
                  }}
                >
                  {only
                    ? `Add ${only.username}`
                    : (hint ?? "Add observer")}
                </button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
