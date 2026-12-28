"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Loader2 } from "lucide-react";

import { FriendAvatar } from "@/components/friends/friend-avatar";
import { AccountMenu } from "@/components/lobby/account-menu";
import { MatchInviteOverlay } from "@/components/match/match-invite-overlay";
import { useMatchHome } from "@/components/match/use-match-home";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendToLogin } from "@/lib/auth/send-to-login";
import { readSessionId } from "@/lib/auth/session-storage";
import { joinAsSpectatorAction } from "@/lib/match/actions";
import { MATCH_UNEXPECTED_MESSAGE, matchErrorMessage } from "@/lib/match/error-copy";
import {
  acceptFriendAction,
  listFriendsAction,
  rejectFriendAction,
  requestFriendAction,
  searchUsersAction,
  unfriendAction,
} from "@/lib/friends/actions";
import {
  FRIENDS_UNEXPECTED_MESSAGE,
  friendsErrorMessage,
} from "@/lib/friends/error-copy";
import {
  FRIENDS_POLL_MS,
  SEARCH_MIN_CHARS,
  type FriendRelation,
  type FriendRowDto,
  type FriendsListDto,
  type SearchHitDto,
} from "@/lib/friends/types";

const SEARCH_DEBOUNCE_MS = 300;

function session() {
  return readSessionId();
}

function relationLabel(relation: FriendRelation) {
  if (relation === "friends") return "Friends";
  if (relation === "outgoing") return "Sent";
  if (relation === "incoming") return "Incoming";
  return null;
}

export function FriendsPage() {
  const router = useRouter();
  const match = useMatchHome();
  const [list, setList] = useState<FriendsListDto | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHitDto[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [panelDismissed, setPanelDismissed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingKeys, setPendingKeys] = useState<Set<string>>(() => new Set());
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const pendingRef = useRef(new Set<string>());
  const searchRootRef = useRef<HTMLDivElement>(null);

  const fail = useCallback(
    (code: Parameters<typeof friendsErrorMessage>[0]) => {
      if (code === "forbidden") {
        sendToLogin();
        return;
      }
      setMessage(friendsErrorMessage(code));
    },
    [],
  );

  const applyList = useCallback((data: FriendsListDto) => {
    setMessage(null);
    setList(data);
    setHits((prev) =>
      prev
        ? prev.map((hit) => {
            if (data.friends.some((row) => row.id === hit.id)) {
              return { ...hit, relation: "friends" as const };
            }
            if (data.outgoing.some((row) => row.id === hit.id)) {
              return { ...hit, relation: "outgoing" as const };
            }
            if (data.incoming.some((row) => row.id === hit.id)) {
              return { ...hit, relation: "incoming" as const };
            }
            return { ...hit, relation: "none" as const };
          })
        : prev,
    );
  }, []);

  const loadList = useCallback(async () => {
    const result = await listFriendsAction(session());
    if (!result.ok) {
      fail(result.code);
      return;
    }
    applyList(result.data);
  }, [applyList, fail]);

  useEffect(() => {
    let cancelled = false;
    void listFriendsAction(session()).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        fail(result.code);
        return;
      }
      applyList(result.data);
    });
    const timer = window.setInterval(() => {
      void loadList();
    }, FRIENDS_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [applyList, fail, loadList]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < SEARCH_MIN_CHARS) {
      setHits(null);
      setSearching(false);
      return;
    }

    setHits(null);
    setSearching(true);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await searchUsersAction(session(), trimmed);
          if (cancelled) return;
          if (!result.ok) {
            fail(result.code);
            setHits(null);
            return;
          }
          setHits(result.data);
        } catch {
          if (cancelled) return;
          setMessage(FRIENDS_UNEXPECTED_MESSAGE);
          setHits(null);
        } finally {
          if (!cancelled) setSearching(false);
        }
      })();
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [fail, query]);

  const needle = query.trim().toLowerCase();
  const showPanel =
    !panelDismissed &&
    needle.length >= SEARCH_MIN_CHARS &&
    (searching || hits !== null);

  useEffect(() => {
    if (!showPanel && !menuId) return;
      const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuId) {
        const row = document.getElementById(`friend-row-${menuId}`);
        if (!row?.contains(target)) {
          setMenuId(null);
          setConfirmId(null);
        }
      }
      if (showPanel && !searchRootRef.current?.contains(target)) {
        setPanelDismissed(true);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuId) {
        setMenuId(null);
        setConfirmId(null);
        return;
      }
      setPanelDismissed(true);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuId, showPanel]);

  async function watchMatch(friendId: string, matchId: string) {
    const key = `watch:${friendId}`;
    if (pendingRef.current.has(key)) return;
    pendingRef.current.add(key);
    setPendingKeys(new Set(pendingRef.current));
    setMessage(null);
    try {
      const result = await joinAsSpectatorAction(session(), matchId);
      if (!result.ok) {
        if (result.code === "forbidden") {
          sendToLogin();
          return;
        }
        setMessage(matchErrorMessage(result.code));
        return;
      }
      router.push(`/match/${matchId}`);
    } catch {
      setMessage(MATCH_UNEXPECTED_MESSAGE);
    } finally {
      pendingRef.current.delete(key);
      setPendingKeys(new Set(pendingRef.current));
    }
  }

  async function run(
    key: string,
    work: () => Promise<Awaited<ReturnType<typeof listFriendsAction>>>,
  ) {
    if (pendingRef.current.has(key)) return false;
    pendingRef.current.add(key);
    setPendingKeys(new Set(pendingRef.current));
    setMessage(null);
    try {
      const result = await work();
      if (!result.ok) {
        fail(result.code);
        return false;
      }
      applyList(result.data);
      return true;
    } catch {
      setMessage(FRIENDS_UNEXPECTED_MESSAGE);
      return false;
    } finally {
      pendingRef.current.delete(key);
      setPendingKeys(new Set(pendingRef.current));
    }
  }

  const listBody = list ?? {
    friends: [],
    incoming: [],
    outgoing: [],
  };
  const visibleFriends = needle
    ? listBody.friends.filter((user) =>
        user.username.toLowerCase().includes(needle),
      )
    : listBody.friends;

  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <AccountMenu showHome />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-16 pb-8">
        <MatchInviteOverlay
          invites={match.matchHome?.incomingInvites ?? []}
          pending={match.pending}
          onAccept={(matchId) => void match.acceptInvite(matchId)}
          onDecline={(matchId) => void match.declineInvite(matchId)}
        />
        <h1 className="font-heading text-3xl">Friends</h1>
        {message || match.message ? (
          <p className="flex items-center gap-3 text-sm text-danger">
            <span>{message ?? match.message}</span>
            {message && list === null ? (
              <button
                type="button"
                className="text-foreground hover:underline"
                onClick={() => void loadList()}
              >
                Retry
              </button>
            ) : null}
          </p>
        ) : null}

        <div ref={searchRootRef} className="relative">
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPanelDismissed(false);
            }}
            onFocus={() => setPanelDismissed(false)}
            placeholder="Search"
            aria-label="Search"
            autoComplete="off"
          />
          {showPanel ? (
            <div className="absolute top-full right-0 left-0 z-20 mt-1 overflow-hidden rounded-md border border-border bg-hud shadow-[0_8px_40px_rgb(0_0_0_/_.55)]">
              {hits === null ? (
                <div
                  className="flex h-10 items-center justify-center"
                  role="status"
                >
                  <Loader2
                    className="size-4 animate-spin text-amber"
                    aria-hidden
                  />
                  <span className="sr-only">Searching</span>
                </div>
              ) : hits.length === 0 ? (
                <p className="px-3 py-2 text-sm text-muted-foreground">
                  No users found.
                </p>
              ) : (
                <ul className="max-h-60 overflow-y-auto">
                  {hits.map((hit) => {
                    const label = relationLabel(hit.relation);
                    const addKey = `add:${hit.id}`;
                    return (
                      <li
                        key={hit.id}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <FriendAvatar avatarId={hit.avatarId} />
                          <span className="truncate">{hit.username}</span>
                        </span>
                        {label ? (
                          <span className="text-xs text-muted-foreground">
                            {label}
                          </span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            disabled={pendingKeys.has(addKey)}
                            onClick={() =>
                              void run(addKey, () =>
                                requestFriendAction(session(), hit.id),
                              )
                            }
                          >
                            Add
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}
        </div>

        {listBody.incoming.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {listBody.incoming.map((user) => {
              const acceptKey = `accept:${user.id}`;
              const declineKey = `decline:${user.id}`;
              return (
                <li
                  key={user.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FriendAvatar avatarId={user.avatarId} />
                    <span className="truncate">{user.username}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      disabled={pendingKeys.has(acceptKey)}
                      onClick={() =>
                        void run(acceptKey, () =>
                          acceptFriendAction(session(), user.id),
                        )
                      }
                    >
                      Accept
                    </Button>
                    <button
                      type="button"
                      className="text-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
                      disabled={pendingKeys.has(declineKey)}
                      onClick={() =>
                        void run(declineKey, () =>
                          rejectFriendAction(session(), user.id),
                        )
                      }
                    >
                      Decline
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}

        {listBody.outgoing.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            {listBody.outgoing.length} sent
          </p>
        ) : null}

        {list === null ? (
          message ? null : (
            <div className="flex h-8 items-center justify-center" role="status">
              <Loader2 className="size-5 animate-spin text-amber" aria-hidden />
              <span className="sr-only">Loading</span>
            </div>
          )
        ) : visibleFriends.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {needle ? "No friends match." : "No friends yet."}
          </p>
        ) : (
          <ul className="flex flex-col">
            {visibleFriends.map((user) => (
              <FriendRow
                key={user.id}
                user={user}
                open={menuId === user.id}
                confirming={confirmId === user.id}
                watchPending={pendingKeys.has(`watch:${user.id}`)}
                removePending={pendingKeys.has(`remove:${user.id}`)}
                onWatch={() => {
                  if (!user.watchMatchId) return;
                  void watchMatch(user.id, user.watchMatchId);
                }}
                onToggle={() => {
                  setMenuId((current) => (current === user.id ? null : user.id));
                  setConfirmId(null);
                }}
                onAsk={() => setConfirmId(user.id)}
                onCancel={() => setConfirmId(null)}
                onRemove={() => {
                  void run(`remove:${user.id}`, () =>
                    unfriendAction(session(), user.id),
                  ).then((ok) => {
                    if (!ok) return;
                    setMenuId(null);
                    setConfirmId(null);
                  });
                }}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function FriendRow({
  user,
  open,
  confirming,
  watchPending,
  removePending,
  onWatch,
  onToggle,
  onAsk,
  onCancel,
  onRemove,
}: {
  user: FriendRowDto;
  open: boolean;
  confirming: boolean;
  watchPending: boolean;
  removePending: boolean;
  onWatch: () => void;
  onToggle: () => void;
  onAsk: () => void;
  onCancel: () => void;
  onRemove: () => void;
}) {
  return (
    <li
      id={`friend-row-${user.id}`}
      className="relative flex items-center justify-between gap-2 py-2"
    >
      <span className="flex min-w-0 items-center gap-2">
        <FriendAvatar
          avatarId={user.avatarId}
          online={user.online}
          busy={user.busy}
        />
        <span className="truncate">{user.username}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
      {user.watchMatchId ? (
        <button
          type="button"
          className="cursor-pointer px-2 text-sm text-foreground hover:text-amber disabled:opacity-50"
          disabled={watchPending}
          onClick={onWatch}
        >
          Watch
        </button>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Actions for ${user.username}`}
        onClick={onToggle}
      >
        <Ellipsis />
      </Button>
      </span>
      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-30 mt-1 min-w-40 overflow-hidden rounded-md border border-amber/40 bg-hud shadow-[0_8px_40px_rgb(0_0_0_/_.55)]"
        >
          {confirming ? (
            <div className="flex flex-col gap-2 px-3 py-2">
              <p className="text-sm">Remove {user.username}?</p>
              <span className="flex items-center gap-3">
                <button
                  type="button"
                  className="text-sm text-danger disabled:opacity-50"
                  disabled={removePending}
                  onClick={onRemove}
                >
                  Remove
                </button>
                <button
                  type="button"
                  className="text-sm text-muted-foreground hover:text-foreground"
                  onClick={onCancel}
                >
                  Cancel
                </button>
              </span>
            </div>
          ) : (
            <button
              type="button"
              role="menuitem"
              className="block w-full cursor-pointer px-3 py-2 text-left text-sm text-danger hover:bg-muted"
              onClick={onAsk}
            >
              Unfriend
            </button>
          )}
        </div>
      ) : null}
    </li>
  );
}
