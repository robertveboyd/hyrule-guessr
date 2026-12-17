"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import { LobbyShell, StatusLine, lobbyCtaClassName } from "@/components/lobby/lobby-shell";
import { Button } from "@/components/ui/button";
import { RoundTimer } from "@/components/practice/round-timer";
import { LOBBY_EXPIRY_LABEL, openSeatInviteHint } from "@/lib/match/copy";
import { matchErrorMessage } from "@/lib/match/error-copy";
import type { MatchLobbyDto } from "@/lib/match/types";
import { cn } from "@/lib/utils";

type SeatView = {
  seat: MatchLobbyDto["seats"][number];
  invite: MatchLobbyDto["invites"][number] | null;
};

const seatRowClassName =
  "grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-3";

export function MatchLobbyLoading() {
  return (
    <LobbyShell title="Versus" pinned menu={false}>
      <div className="flex w-full max-w-2xl flex-col items-center gap-4">
        <div className={cn(seatRowClassName, "h-36")} aria-hidden>
          <div className="rounded-md border border-border/40" />
          <div className="w-16" />
          <div className="rounded-md border border-border/40" />
        </div>
        <div className="h-8 w-full max-w-lg" aria-hidden />
        <div className="flex flex-col items-center gap-2">
          <StatusLine />
          <div
            className={cn(
              "flex h-8 items-center justify-center",
              lobbyCtaClassName,
            )}
            role="status"
          >
            <Loader2 className="size-5 animate-spin text-amber" aria-hidden />
            <span className="sr-only">Loading</span>
          </div>
          <div className="h-5" aria-hidden />
        </div>
      </div>
    </LobbyShell>
  );
}

export function MatchLobby({
  lobby,
  userId,
  pending,
  unavailable,
  message,
  onInvite,
  onInviteWatch,
  onAccept,
  onDecline,
  onStart,
  onLeave,
  onRemove,
  onRetry,
}: {
  lobby: MatchLobbyDto;
  userId: string;
  pending: boolean;
  unavailable: boolean;
  message: string | null;
  onInvite: (friendId: string) => void;
  onInviteWatch: (friendId: string) => void;
  onAccept: () => void;
  onDecline: () => void;
  onStart: () => void;
  onLeave: () => void;
  onRemove: (targetUserId: string) => void;
  onRetry?: () => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const lockRef = useRef(false);
  const isHost = lobby.hostUserId === userId;
  const invitee = lobby.youRole === "invitee";
  const blockingInviteIds = new Set(
    lobby.invites
      .filter(
        (invite) => invite.status === "pending" || invite.status === "accepted",
      )
      .map((invite) => invite.userId),
  );
  const seatedIds = new Set(
    lobby.seats.map((seat) => seat.userId).filter(Boolean),
  );
  const inviteable = lobby.friends.filter(
    (friend) => !blockingInviteIds.has(friend.id) && !seatedIds.has(friend.id),
  );
  const playerSeats = lobby.seats.filter((seat) => seat.role !== "host_observer");
  const pendingInvites = lobby.invites.filter(
    (invite) => invite.kind === "player" && invite.status === "pending",
  );
  const watchers = lobby.invites.filter(
    (invite) =>
      invite.kind === "spectator" &&
      (invite.status === "pending" || invite.status === "accepted"),
  );
  const watchInviteable = inviteable.filter(
    (friend) => friend.online && !friend.busy,
  );
  let pendingCursor = 0;
  const cards: SeatView[] = playerSeats.map((seat) => {
    const invite = seat.userId
      ? null
      : (pendingInvites[pendingCursor++] ?? null);
    return { seat, invite };
  });
  const canLeave =
    lobby.status === "lobby" &&
    lobby.youRole !== "invitee" &&
    lobby.youRole !== "none";

  useEffect(() => {
    if (!pending) {
      lockRef.current = false;
      setActive(null);
    }
  }, [pending]);

  useEffect(() => {
    if (!leaveConfirm) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setLeaveConfirm(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leaveConfirm]);

  function run(key: string, action: () => void) {
    if (lockRef.current || pending) return;
    lockRef.current = true;
    setActive(key);
    action();
  }

  function busy(key: string) {
    return pending && active === key;
  }

  return (
    <LobbyShell title="Versus" pinned menu={false}>
      <div className="flex w-full max-w-2xl flex-col items-center gap-4">
        {lobby.hostRole === "observer" ? (
          <p className="h-5 text-center text-sm text-muted-foreground">
            {isHost
              ? "You're hosting — you won't guess."
              : "The host is watching this match."}
          </p>
        ) : null}

        <div className={cn(seatRowClassName, "relative z-10")}>
          {cards[0] ? (
            <SeatCard
              card={cards[0]}
              you={
                cards[0].seat.userId === userId ||
                Boolean(invitee && cards[0].invite?.userId === userId)
              }
              tone="p1"
              inviteable={inviteable}
              showInvite={hostCanInvite(isHost, invitee, cards[0])}
              invitePending={busy("invite")}
              remove={seatRemove(isHost, invitee, lobby.hostUserId, cards[0])}
              removePending={busy(
                `remove:${cards[0].seat.userId ?? cards[0].invite?.userId ?? ""}`,
              )}
              onInvite={(friendId) =>
                run("invite", () => onInvite(friendId))
              }
              onRemove={(targetUserId) =>
                run(`remove:${targetUserId}`, () => onRemove(targetUserId))
              }
            />
          ) : null}
          <div className="flex w-16 shrink-0 flex-col items-center justify-center gap-1 px-1">
            <span className="font-heading text-sm text-amber">VS</span>
            <p className="text-[0.65rem] leading-none uppercase tracking-[0.14em] text-muted-foreground">
              {LOBBY_EXPIRY_LABEL}
            </p>
            <RoundTimer
              endsAt={lobby.lobbyExpiresAt}
              dangerBelowMs={60_000}
              className="text-xs"
            />
          </div>
          {cards[1] ? (
            <SeatCard
              card={cards[1]}
              you={
                cards[1].seat.userId === userId ||
                Boolean(invitee && cards[1].invite?.userId === userId)
              }
              tone="p2"
              inviteable={inviteable}
              showInvite={hostCanInvite(isHost, invitee, cards[1])}
              invitePending={busy("invite")}
              remove={seatRemove(isHost, invitee, lobby.hostUserId, cards[1])}
              removePending={busy(
                `remove:${cards[1].seat.userId ?? cards[1].invite?.userId ?? ""}`,
              )}
              onInvite={(friendId) =>
                run("invite", () => onInvite(friendId))
              }
              onRemove={(targetUserId) =>
                run(`remove:${targetUserId}`, () => onRemove(targetUserId))
              }
            />
          ) : null}
        </div>

        <WatchRow
          isHost={isHost}
          invitee={invitee}
          youRole={lobby.youRole}
          watchers={watchers}
          watchInviteable={watchInviteable}
          inviteableCount={inviteable.length}
          someoneBusy={inviteable.some((friend) => friend.online && friend.busy)}
          pending={busy("watch")}
          removePending={(userId) => busy(`remove:${userId}`)}
          onInvite={(friendId) => run("watch", () => onInviteWatch(friendId))}
          onRemove={(userId) => run(`remove:${userId}`, () => onRemove(userId))}
        />

        <div className="flex flex-col items-center gap-2">
          <StatusLine tone={message || unavailable ? "danger" : "muted"}>
            {message
              ? message
              : unavailable
                ? matchErrorMessage("unavailable")
                : null}
          </StatusLine>

          {invitee ? (
            <Button
              type="button"
              className={lobbyCtaClassName}
              disabled={busy("accept")}
              onClick={() => run("accept", onAccept)}
            >
              Accept
            </Button>
          ) : null}

          {!invitee && unavailable && onRetry ? (
            <Button
              type="button"
              className={lobbyCtaClassName}
              disabled={busy("retry")}
              onClick={() => run("retry", onRetry)}
            >
              Retry
            </Button>
          ) : null}

          {isHost && lobby.status === "lobby" && !(unavailable && onRetry) ? (
            <Button
              type="button"
              className={lobbyCtaClassName}
              disabled={busy("start") || !lobby.canStart || unavailable}
              onClick={() => run("start", onStart)}
            >
              Start
            </Button>
          ) : null}

          {invitee ? (
            <button
              type="button"
              className="h-5 text-sm leading-5 text-muted-foreground hover:text-foreground disabled:opacity-50"
              disabled={busy("decline")}
              onClick={() => run("decline", onDecline)}
            >
              Decline
            </button>
          ) : canLeave ? (
            leaveConfirm ? (
              <div className="flex h-5 items-center justify-center gap-3 overflow-hidden text-sm leading-5 whitespace-nowrap">
                <span>Leave this lobby?</span>
                <button
                  type="button"
                  className="text-danger disabled:opacity-50"
                  disabled={busy("leave")}
                  onClick={() => run("leave", onLeave)}
                >
                  Leave
                </button>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => setLeaveConfirm(false)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="h-5 text-sm leading-5 text-muted-foreground hover:text-foreground"
                onClick={() => setLeaveConfirm(true)}
              >
                Leave lobby
              </button>
            )
          ) : null}
        </div>
      </div>
    </LobbyShell>
  );
}

function WatchRow({
  isHost,
  invitee,
  youRole,
  watchers,
  watchInviteable,
  inviteableCount,
  someoneBusy,
  pending,
  removePending,
  onInvite,
  onRemove,
}: {
  isHost: boolean;
  invitee: boolean;
  youRole: MatchLobbyDto["youRole"];
  watchers: MatchLobbyDto["invites"];
  watchInviteable: MatchLobbyDto["friends"];
  inviteableCount: number;
  someoneBusy: boolean;
  pending: boolean;
  removePending: (userId: string) => boolean;
  onInvite: (friendId: string) => void;
  onRemove: (userId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const canHost = isHost && !invitee;
  const canAdd = canHost && watchInviteable.length > 0;
  const hint =
    canHost && !canAdd && watchers.length === 0
      ? openSeatInviteHint({
          hasFriends: inviteableCount > 0,
          freeOnline: false,
          onlineBusy: someoneBusy,
        })
      : null;
  const canOpen = youRole !== "spectator" && (canHost || watchers.length > 0);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const only = watchers.length === 1 ? watchers[0] : null;
  const label = only
    ? only.status === "pending"
      ? `${only.username} invited`
      : `${only.username} is watching`
    : watchers.length > 1
      ? `${watchers.length} watching`
      : canHost
        ? "Invite an observer"
        : "No one watching";

  return (
    <div
      ref={rootRef}
      className="relative flex h-8 w-full max-w-lg items-center justify-center text-sm"
    >
      {youRole === "spectator" ? (
        <span className="truncate text-muted-foreground">
          You'll watch this match
        </span>
      ) : canOpen ? (
        <button
          type="button"
          className="max-w-full truncate text-muted-foreground hover:text-foreground"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((value) => !value)}
        >
          {label}
        </button>
      ) : (
        <span className="text-muted-foreground">{label}</span>
      )}
      {open && canOpen ? (
        <div
          role="menu"
          className="absolute top-full left-1/2 z-30 mt-1 max-h-44 w-56 -translate-x-1/2 overflow-y-auto rounded-md border border-border bg-hud py-1 shadow-md"
        >
          {canAdd
            ? watchInviteable.map((friend) => (
                <button
                  key={friend.id}
                  type="button"
                  role="menuitem"
                  className="block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                  disabled={pending}
                  onClick={() => onInvite(friend.id)}
                >
                  {friend.username}
                </button>
              ))
            : hint ? (
                <p className="px-3 py-2 text-sm text-muted-foreground">{hint}</p>
              ) : null}
          {watchers.map((watcher) => (
            <div
              key={watcher.userId}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <span className="min-w-0 truncate">{watcher.username}</span>
              {canHost ? (
                <button
                  type="button"
                  className="shrink-0 text-sm text-danger disabled:opacity-50"
                  disabled={removePending(watcher.userId)}
                  onClick={() => onRemove(watcher.userId)}
                >
                  {watcher.status === "pending" ? "Cancel" : "Remove"}
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function hostCanInvite(isHost: boolean, invitee: boolean, card: SeatView) {
  return isHost && !invitee && !card.seat.userId && !card.invite;
}

function seatRemove(
  isHost: boolean,
  invitee: boolean,
  hostUserId: string,
  card: SeatView,
): { label: string; userId: string } | null {
  if (!isHost || invitee) return null;
  const targetId = card.seat.userId ?? card.invite?.userId ?? null;
  if (!targetId || targetId === hostUserId) return null;
  return {
    label: card.seat.userId ? "Kick" : "Cancel",
    userId: targetId,
  };
}

function SeatCard({
  card,
  you,
  tone,
  inviteable,
  showInvite,
  invitePending,
  remove,
  removePending,
  onInvite,
  onRemove,
}: {
  card: SeatView;
  you: boolean;
  tone: "p1" | "p2";
  inviteable: MatchLobbyDto["friends"];
  showInvite: boolean;
  invitePending: boolean;
  remove: { label: string; userId: string } | null;
  removePending: boolean;
  onInvite: (friendId: string) => void;
  onRemove: (targetUserId: string) => void;
}) {
  const onlineFriends = inviteable.filter(
    (friend) => friend.online && !friend.busy,
  );
  const hint = showInvite
    ? openSeatInviteHint({
        hasFriends: inviteable.length > 0,
        freeOnline: onlineFriends.length > 0,
        onlineBusy: inviteable.some((friend) => friend.online && friend.busy),
      })
    : null;
  const title = you ? "You" : (card.seat.username ?? card.invite?.username);

  return (
    <div
      className={cn(
        "relative flex h-36 min-w-0 flex-col items-center justify-center overflow-visible rounded-md border bg-hud px-4 text-center",
        you
          ? tone === "p1"
            ? "border-p1"
            : "border-p2"
          : tone === "p1"
            ? "border-p1/40"
            : "border-p2/40",
      )}
    >
      {showInvite && onlineFriends.length > 0 ? (
        <InviteMenu
          friends={onlineFriends}
          pending={invitePending}
          tone={tone}
          rootClassName="h-full"
          triggerClassName="h-full font-heading text-xl"
          onInvite={onInvite}
        />
      ) : (
        <>
          <p
            className={cn(
              "w-full truncate",
              title
                ? "font-heading text-xl leading-8"
                : hint
                  ? "text-sm text-muted-foreground"
                  : "font-heading text-xl leading-8 text-muted-foreground",
            )}
          >
            {title ?? hint ?? "Open"}
          </p>
          {remove ? (
            <button
              type="button"
              className="text-sm text-danger disabled:opacity-50"
              disabled={removePending}
              aria-label={
                remove.label === "Cancel" ? "Cancel invite" : remove.label
              }
              onClick={() => onRemove(remove.userId)}
            >
              {remove.label}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

export function InviteMenu({
  friends,
  pending,
  tone,
  label = "Invite",
  keepLabel = false,
  rootClassName,
  triggerClassName,
  onInvite,
}: {
  friends: MatchLobbyDto["friends"];
  pending: boolean;
  tone: "p1" | "p2";
  label?: string;
  keepLabel?: boolean;
  rootClassName?: string;
  triggerClassName?: string;
  onInvite: (friendId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const only = friends.length === 1 ? friends[0] : null;
  const triggerClass = cn(
    "flex w-full cursor-pointer items-center justify-center gap-1 rounded-md outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
    triggerClassName ? null : "h-8 text-sm",
    keepLabel
      ? "text-sm text-muted-foreground"
      : tone === "p1"
        ? "text-p1"
        : "text-p2",
    triggerClassName,
  );

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (only && !keepLabel) {
    return (
      <button
        type="button"
        className={triggerClass}
        disabled={pending}
        aria-label={`Invite ${only.username}`}
        onClick={() => onInvite(only.id)}
      >
        <span className="truncate">Invite {only.username}</span>
      </button>
    );
  }

  if (only && keepLabel) {
    return (
      <button
        type="button"
        className={triggerClass}
        disabled={pending}
        aria-label={`Invite ${only.username} to watch`}
        onClick={() => onInvite(only.id)}
      >
        {label}
      </button>
    );
  }

  return (
    <div ref={rootRef} className={cn("relative w-full", rootClassName ?? "h-8")}>
      <button
        type="button"
        className={triggerClass}
        disabled={pending}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={keepLabel ? label : "Invite an online friend"}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        {keepLabel ? null : (
          <ChevronDown className={cn("size-3.5", open && "rotate-180")} />
        )}
      </button>
      {open ? (
        <ul
          role="menu"
          className="absolute top-full right-0 left-0 z-30 mt-1 max-h-44 min-w-36 overflow-y-auto rounded-md border border-border bg-background py-1 shadow-md"
        >
          {friends.map((friend) => (
            <li key={friend.id}>
              <button
                type="button"
                role="menuitem"
                className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm hover:bg-muted"
                disabled={pending}
                onClick={() => {
                  setOpen(false);
                  onInvite(friend.id);
                }}
              >
                <span className="min-w-0 truncate">{friend.username}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
