"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { HomeLoading } from "@/components/lobby/home-idle-actions";
import { useReportHomeReady } from "@/components/lobby/home-ready";
import { LobbyShell, StatusLine, lobbyCtaClassName } from "@/components/lobby/lobby-shell";
import { MatchInviteOverlay } from "@/components/match/match-invite-overlay";
import { useMatchHome } from "@/components/match/use-match-home";
import { Button } from "@/components/ui/button";
import { sendToLogin } from "@/lib/auth/send-to-login";
import { readSessionId } from "@/lib/auth/session-storage";
import { createMatchAction } from "@/lib/match/actions";
import { MATCH_UNEXPECTED_MESSAGE, matchErrorMessage } from "@/lib/match/error-copy";
import {
  loadPracticeHomeAction,
  startPracticeAction,
} from "@/lib/practice/actions";
import {
  PRACTICE_UNEXPECTED_MESSAGE,
  practiceErrorMessage,
} from "@/lib/practice/error-copy";
import type { PracticeHomeDto } from "@/lib/practice/types";

function subscribeClient() {
  return () => {};
}

function getClientBooted() {
  return true;
}

function getServerBooted() {
  return false;
}

export function PracticeHome() {
  const router = useRouter();
  const booted = useSyncExternalStore(
    subscribeClient,
    getClientBooted,
    getServerBooted,
  );
  const [home, setHome] = useState<PracticeHomeDto | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"play" | "versus" | null>(null);
  const pendingRef = useRef(false);
  const aliveRef = useRef(true);
  const match = useMatchHome();

  const consumeHome = useCallback(
    (
      result: Awaited<ReturnType<typeof loadPracticeHomeAction>>,
      cancelled?: boolean,
    ) => {
      if (cancelled || !aliveRef.current) return;
      if (!result.ok) {
        if (result.code === "forbidden") {
          sendToLogin();
          return;
        }
        setMessage(practiceErrorMessage(result.code));
        return;
      }
      setMessage(null);
      setHome(result.data);
    },
    [],
  );

  const requestHome = useCallback(() => {
    setMessage(null);
    return loadPracticeHomeAction(readSessionId())
      .then((result) => consumeHome(result))
      .catch(() => {
        if (aliveRef.current) {
          setMessage(PRACTICE_UNEXPECTED_MESSAGE);
        }
      });
  }, [consumeHome]);

  useEffect(() => {
    aliveRef.current = true;
    let cancelled = false;
    void loadPracticeHomeAction(readSessionId())
      .then((result) => consumeHome(result, cancelled))
      .catch(() => {
        if (!cancelled) {
          setMessage(PRACTICE_UNEXPECTED_MESSAGE);
        }
      });
    return () => {
      cancelled = true;
      aliveRef.current = false;
    };
  }, [consumeHome]);

  async function start() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("play");
    setMessage(null);
    let started = false;
    try {
      const result = await startPracticeAction(readSessionId(), "casual");
      if (!result.ok) {
        if (result.code === "forbidden") {
          sendToLogin();
          return;
        }
        setMessage(practiceErrorMessage(result.code));
        return;
      }
      started = true;
      router.push("/play");
    } catch {
      setMessage(PRACTICE_UNEXPECTED_MESSAGE);
    } finally {
      if (!started) {
        pendingRef.current = false;
        setPending(null);
      }
    }
  }

  async function versus() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending("versus");
    setMessage(null);
    let started = false;
    try {
      const result = await createMatchAction(readSessionId(), "player");
      if (!result.ok) {
        if (result.code === "forbidden") {
          sendToLogin();
          return;
        }
        setMessage(matchErrorMessage(result.code));
        return;
      }
      started = true;
      router.push(`/match/${result.data.matchId}`);
    } catch {
      setMessage(MATCH_UNEXPECTED_MESSAGE);
    } finally {
      if (!started) {
        pendingRef.current = false;
        setPending(null);
      }
    }
  }

  const view = home;
  const active = view?.active;
  const matchReady = match.matchReady;
  const error = message ?? match.message;
  const matchBusy = match.pending;
  const rejoin = match.matchHome?.rejoin ?? null;
  const inviteOverlay = (
    <MatchInviteOverlay
      invites={match.matchHome?.incomingInvites ?? []}
      pending={matchBusy || pending !== null}
      onAccept={(matchId) => void match.acceptInvite(matchId)}
      onDecline={(matchId) => void match.declineInvite(matchId)}
    />
  );

  useReportHomeReady(
    booted &&
      ((view !== null && matchReady) || (message !== null && view === null)),
  );

  if (!booted || !view || !matchReady) {
    if (booted && message && !view) {
      return (
        <LobbyShell pinned>
          <StatusLine tone="danger">{message}</StatusLine>
          <Button
            type="button"
            className={lobbyCtaClassName}
            onClick={() => void requestHome()}
          >
            Retry
          </Button>
        </LobbyShell>
      );
    }
    return <HomeLoading />;
  }

  const runStatus = active
    ? active.phase === "summary"
      ? `${active.mode === "timed" ? "Timed" : "Casual"} run — summary`
      : `${active.mode === "timed" ? "Timed" : "Casual"} run in progress — round ${active.roundIndex}`
    : null;

  return (
    <>
      {inviteOverlay}
      <LobbyShell pinned>
        <StatusLine tone={error ? "danger" : "muted"}>
          {error ?? (rejoin ? "Finish or leave your match first." : runStatus)}
        </StatusLine>
        <div className="flex flex-col items-center gap-2">
          {rejoin ? (
            <Button asChild className={lobbyCtaClassName}>
              <Link href={`/match/${rejoin.matchId}`}>Rejoin</Link>
            </Button>
          ) : active ? (
            <Button asChild className={lobbyCtaClassName}>
              <Link href="/play">Continue</Link>
            </Button>
          ) : (
            <Button
              type="button"
              className={lobbyCtaClassName}
              disabled={matchBusy || pending === "play"}
              onClick={() => void start()}
            >
              Play
            </Button>
          )}
          {rejoin && active ? (
            <Button asChild variant="outline" className={lobbyCtaClassName}>
              <Link href="/play">Continue</Link>
            </Button>
          ) : null}
          {!rejoin ? (
            <Button
              type="button"
              variant="outline"
              className={lobbyCtaClassName}
              disabled={matchBusy || pending === "versus"}
              onClick={() => void versus()}
            >
              Versus
            </Button>
          ) : null}
        </div>
      </LobbyShell>
    </>
  );
}
