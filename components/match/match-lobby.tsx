"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Eye, Loader2, Plus } from "lucide-react";

import { AccountMenu } from "@/components/lobby/account-menu";
import { StatusLine } from "@/components/lobby/lobby-shell";
import { Button } from "@/components/ui/button";
import { RoundTimer } from "@/components/practice/round-timer";
import { avatarPortraitSrc } from "@/lib/avatars/catalog";
import { LOBBY_EXPIRY_LABEL, openSeatInviteHint } from "@/lib/match/copy";
import { matchErrorMessage } from "@/lib/match/error-copy";
import type { MatchLobbyDto } from "@/lib/match/types";
import { cn } from "@/lib/utils";

type SeatView = {
  seat: MatchLobbyDto["seats"][number];
  invite: MatchLobbyDto["invites"][number] | null;
};

function VersusFrame({
  expiry,
  children,
  footer,
}: {
  expiry?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-svh flex-1 flex-col px-4 pt-16 pb-20 sm:px-6">
      <AccountMenu />
      <h1 className="text-center font-heading text-4xl sm:text-5xl">Versus</h1>
      <div className="mt-2 flex h-8 items-center justify-center gap-2 text-xs tracking-[0.14em] text-muted-foreground uppercase">
        {expiry}
      </div>
      <div className="relative mx-auto mt-4 flex aspect-[6/5] w-full max-w-lg flex-row gap-3">
        {children}
        <div className="pointer-events-none absolute top-1/2 left-1/2 z-20 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-amber/50 bg-slate/85 font-heading text-lg text-amber shadow-[0_8px_30px_rgb(0_0_0_/_.5)] sm:size-16 sm:text-xl">
          VS
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-lg flex-col items-center">{footer}</div>
    </div>
  );
}

function SeatPanel({
  tone,
  you = false,
  pending = false,
  portrait = null,
  children,
}: {
  tone: "p1" | "p2";
  you?: boolean;
  pending?: boolean;
  portrait?: string | null;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border shadow-[0_12px_40px_rgb(0_0_0_/_.35)]",
        tone === "p1"
          ? you
            ? "border-p1"
            : "border-p1/45"
          : you
            ? "border-amber"
            : "border-amber/45",
      )}
    >
      {portrait ? (
        <img
          src={portrait}
          alt=""
          className="pointer-events-none absolute inset-0 size-full object-cover object-center"
        />
      ) : null}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate via-slate/50 to-slate/10"
        aria-hidden
      />
      <div className="relative mt-auto px-3 pt-16 pb-4 sm:px-5 sm:pb-5">{children}</div>
      {pending ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center" role="status">
          <Loader2 className="size-6 animate-spin text-amber" aria-hidden />
          <span className="sr-only">Working</span>
        </div>
      ) : null}
    </div>
  );
}

export function MatchLobbyLoading() {
  return (
    <VersusFrame
      footer={
        <>
          <div className="mt-4 h-11 w-full" />
          <StatusLine />
          <div className="mt-2 flex w-full flex-col items-center gap-2">
            <div className="flex h-12 w-full items-center justify-center" role="status">
              <Loader2 className="size-5 animate-spin text-amber" aria-hidden />
              <span className="sr-only">Loading</span>
            </div>
            <div className="h-5" />
          </div>
        </>
      }
    >
      <SeatPanel tone="p1" />
      <SeatPanel tone="p2" />
    </VersusFrame>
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

  function run(key: string, action: () => void) {
    if (lockRef.current || pending) return;
    lockRef.current = true;
    setActive(key);
    action();
  }

  function busy(key: string) {
    return pending && active === key;
  }

  const showPrimary =
    invitee ||
    Boolean(!invitee && unavailable && onRetry) ||
    (isHost && lobby.status === "lobby" && !(unavailable && onRetry));
  const hostNote =
    lobby.hostRole === "observer"
      ? isHost
        ? "You're hosting — you won't guess."
        : "The host is watching this match."
      : null;

  return (
    <VersusFrame
      expiry={
        <>
          <span>{LOBBY_EXPIRY_LABEL}</span>
          <RoundTimer
            endsAt={lobby.lobbyExpiresAt}
            dangerBelowMs={60_000}
            className="text-sm tracking-normal"
          />
        </>
      }
      footer={
        <>
          <WatchRow
            isHost={isHost}
            invitee={invitee}
            youRole={lobby.youRole}
            watchers={watchers}
            watchInviteable={watchInviteable}
            inviteableCount={inviteable.length}
            someoneBusy={inviteable.some((friend) => friend.online && friend.busy)}
            pending={busy("watch")}
            removePending={(watcherId) => busy(`remove:${watcherId}`)}
            onInvite={(friendId) => run("watch", () => onInviteWatch(friendId))}
            onRemove={(watcherId) =>
              run(`remove:${watcherId}`, () => onRemove(watcherId))
            }
          />
          <StatusLine tone={message || unavailable ? "danger" : "muted"}>
            {message
              ? message
              : unavailable
                ? matchErrorMessage("unavailable")
                : hostNote}
          </StatusLine>
          <div className="mt-2 flex w-full flex-col items-center gap-2">
            {invitee ? (
              <Button
                type="button"
                className="h-12 w-full text-base"
                disabled={busy("accept")}
                onClick={() => run("accept", onAccept)}
              >
                Accept
              </Button>
            ) : null}

            {!invitee && unavailable && onRetry ? (
              <Button
                type="button"
                className="h-12 w-full text-base"
                disabled={busy("retry")}
                onClick={() => run("retry", onRetry)}
              >
                Retry
              </Button>
            ) : null}

            {isHost && lobby.status === "lobby" && !(unavailable && onRetry) ? (
              <Button
                type="button"
                className="h-12 w-full text-base"
                disabled={busy("start") || !lobby.canStart || unavailable}
                onClick={() => run("start", onStart)}
              >
                Start
              </Button>
            ) : null}

            {showPrimary ? null : <div className="h-12 w-full" aria-hidden />}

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
              <button
                type="button"
                className="h-5 text-sm leading-5 text-muted-foreground hover:text-foreground disabled:opacity-50"
                disabled={busy("leave")}
                onClick={() => run("leave", onLeave)}
              >
                Leave lobby
              </button>
            ) : (
              <div className="h-5" aria-hidden />
            )}
          </div>
        </>
      }
    >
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
          onInvite={(friendId) => run("invite", () => onInvite(friendId))}
          onRemove={(targetUserId) =>
            run(`remove:${targetUserId}`, () => onRemove(targetUserId))
          }
        />
      ) : null}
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
          onInvite={(friendId) => run("invite", () => onInvite(friendId))}
          onRemove={(targetUserId) =>
            run(`remove:${targetUserId}`, () => onRemove(targetUserId))
          }
        />
      ) : null}
    </VersusFrame>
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
  const [inviteOpen, setInviteOpen] = useState(false);
  const [namesOpen, setNamesOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const canHost = isHost && !invitee;
  const canAdd = canHost && watchInviteable.length > 0;
  const hint =
    canHost && !canAdd
      ? openSeatInviteHint({
          hasFriends: inviteableCount > 0,
          freeOnline: false,
          onlineBusy: someoneBusy,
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
  const menuOpen = inviteOpen || namesOpen;

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setInviteOpen(false);
      setNamesOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setInviteOpen(false);
        setNamesOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <div
      ref={rootRef}
      className="relative mt-4 flex h-11 w-full items-center justify-between gap-3"
    >
      <div
        className="relative min-w-0"
        onMouseEnter={() => {
          if (watchers.length === 0) return;
          setInviteOpen(false);
          setNamesOpen(true);
        }}
        onMouseLeave={() => setNamesOpen(false)}
      >
        <button
          type="button"
          className="max-w-full truncate text-sm text-muted-foreground hover:text-foreground"
          aria-expanded={namesOpen}
          aria-haspopup={watchers.length > 0 ? "true" : undefined}
          onClick={() => {
            if (watchers.length === 0) return;
            setInviteOpen(false);
            setNamesOpen((value) => !value);
          }}
          onFocus={() => {
            if (watchers.length === 0) return;
            setInviteOpen(false);
            setNamesOpen(true);
          }}
        >
          {youRole === "spectator" ? `Watching · ${countLabel}` : countLabel}
        </button>
        {namesOpen && watchers.length > 0 ? (
          <div
            role="menu"
            className="absolute top-full left-0 z-30 -mt-1 min-w-44 pt-1"
          >
            <div className="max-h-44 overflow-y-auto rounded-xl border border-amber/40 bg-hud py-1 shadow-[0_8px_40px_rgb(0_0_0_/_.55)]">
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
          </div>
        ) : null}
      </div>
      {canHost ? (
        <div className="relative shrink-0">
          <button
            type="button"
            className="relative flex size-11 cursor-pointer items-center justify-center rounded-xl border border-amber/40 bg-hud text-foreground hover:border-amber disabled:opacity-50"
            aria-label="Invite an observer"
            aria-expanded={inviteOpen}
            aria-haspopup="menu"
            disabled={pending}
            onClick={() => {
              setNamesOpen(false);
              setInviteOpen((value) => !value);
            }}
          >
            <Eye className="size-5" aria-hidden />
            <span className="absolute right-1 bottom-1 flex size-4 items-center justify-center rounded-full bg-amber text-slate">
              <Plus className="size-3" aria-hidden />
            </span>
          </button>
          {inviteOpen ? (
            <div
              role="menu"
              className="absolute top-full right-0 z-30 mt-1 max-h-44 w-52 overflow-y-auto rounded-xl border border-amber/40 bg-hud py-1 shadow-[0_8px_40px_rgb(0_0_0_/_.55)]"
            >
              {canAdd
                ? watchInviteable.map((friend) => (
                    <button
                      key={friend.id}
                      type="button"
                      role="menuitem"
                      className="block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                      disabled={pending}
                      onClick={() => {
                        setInviteOpen(false);
                        onInvite(friend.id);
                      }}
                    >
                      {friend.username}
                    </button>
                  ))
                : (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      {hint ?? "No friends online"}
                    </p>
                  )}
            </div>
          ) : null}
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
  const [picking, setPicking] = useState(false);
  const name = card.seat.username ?? card.invite?.username ?? null;
  const only = showInvite && onlineFriends.length === 1 ? onlineFriends[0] : null;
  const canPick = showInvite && onlineFriends.length > 1;
  const kicker = you
    ? "You"
    : card.invite
      ? "Invited"
      : only
        ? "Invite"
        : "";
  const heading = name ?? (showInvite ? "Invite" : "Open");
  const kickerClassName = cn(
    "h-4 text-xs tracking-[0.16em] uppercase",
    tone === "p1" ? "text-p1" : "text-amber",
  );
  const headingClassName =
    "truncate font-heading text-3xl leading-none drop-shadow-[0_2px_12px_rgb(0_0_0_/_0.75)] sm:text-4xl";

  useEffect(() => {
    if (!picking) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPicking(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picking]);

  const portrait = card.seat.userId ? avatarPortraitSrc(card.seat.avatarId) : null;

  return (
    <SeatPanel
      tone={tone}
      you={you}
      pending={invitePending || removePending}
      portrait={portrait}
    >
      {picking && canPick ? (
        <div>
          <button
            type="button"
            className="mb-2 text-sm text-muted-foreground hover:text-foreground"
            onClick={() => setPicking(false)}
          >
            Close
          </button>
          <ul className="max-h-40 overflow-y-auto rounded-lg bg-slate/75 py-1" role="menu">
            {onlineFriends.map((friend) => (
              <li key={friend.id}>
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                  disabled={invitePending}
                  onClick={() => onInvite(friend.id)}
                >
                  {friend.username}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div>
          <p className={kickerClassName}>{kicker}</p>
          {only ? (
            <button
              type="button"
              className={cn(headingClassName, "block max-w-full text-left")}
              disabled={invitePending}
              aria-label={`Invite ${only.username}`}
              onClick={() => onInvite(only.id)}
            >
              {only.username}
            </button>
          ) : canPick ? (
            <button
              type="button"
              className={cn(headingClassName, "block max-w-full text-left")}
              disabled={invitePending}
              aria-expanded={picking}
              aria-haspopup="menu"
              onClick={() => setPicking(true)}
            >
              Invite
            </button>
          ) : (
            <h2 className={headingClassName}>{heading}</h2>
          )}
          <div className="mt-2 flex h-5 items-center">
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
            ) : hint ? (
              <p className="truncate text-sm text-foreground/80">{hint}</p>
            ) : null}
          </div>
        </div>
      )}
    </SeatPanel>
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
