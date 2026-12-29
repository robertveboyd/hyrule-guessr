"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

import { HomeLoading } from "@/components/lobby/home-idle-actions";
import { HomeFrame, ModePanel } from "@/components/lobby/home-modes";
import { useReportHomeReady } from "@/components/lobby/home-ready";
import { lobbyCtaClassName } from "@/components/lobby/lobby-shell";
import { MatchInviteOverlay } from "@/components/match/match-invite-overlay";
import { useMatchHome } from "@/components/match/use-match-home";
import { PracticeSeedModal } from "@/components/practice/practice-seed-modal";
import { SeedIcon } from "@/components/practice/seed-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { sendToLogin } from "@/lib/auth/send-to-login";
import { readSessionId } from "@/lib/auth/session-storage";
import { createMatchAction } from "@/lib/match/actions";
import { MATCH_UNEXPECTED_MESSAGE, matchErrorMessage } from "@/lib/match/error-copy";
import {
  loadPracticeHomeAction,
  startPracticeAction,
} from "@/lib/practice/actions";
import { PRACTICE_SEED_OPEN } from "@/lib/practice/copy";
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
  const [pending, setPending] = useState<"play" | "versus" | "seed" | null>(
    null,
  );
  const [seedOpen, setSeedOpen] = useState(false);
  const [seedValue, setSeedValue] = useState("");
  const [seedError, setSeedError] = useState<string | null>(null);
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

  async function start(seed?: string) {
    if (pendingRef.current) return;
    const nextSeed = seed?.trim() ? seed : undefined;
    if (seed !== undefined && !nextSeed) {
      setSeedError(practiceErrorMessage("invalid-seed"));
      return;
    }
    pendingRef.current = true;
    setPending(nextSeed ? "seed" : "play");
    setMessage(null);
    setSeedError(null);
    let started = false;
    try {
      const result = await startPracticeAction(
        readSessionId(),
        "casual",
        nextSeed,
      );
      if (!result.ok) {
        if (result.code === "forbidden") {
          sendToLogin();
          return;
        }
        const nextMessage = practiceErrorMessage(result.code);
        if (nextSeed) setSeedError(nextMessage);
        else setMessage(nextMessage);
        return;
      }
      started = true;
      router.push("/play");
    } catch {
      if (nextSeed) setSeedError(PRACTICE_UNEXPECTED_MESSAGE);
      else setMessage(PRACTICE_UNEXPECTED_MESSAGE);
    } finally {
      if (!started) {
        pendingRef.current = false;
        setPending(null);
      }
    }
  }

  function openSeed() {
    if (pendingRef.current) return;
    setSeedError(null);
    setSeedOpen(true);
  }

  function closeSeed() {
    if (pendingRef.current) return;
    setSeedOpen(false);
    setSeedError(null);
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
        <HomeFrame status={message} statusTone="danger" plain>
          <Button
            type="button"
            className={cn(lobbyCtaClassName, "self-center")}
            onClick={() => void requestHome()}
          >
            Retry
          </Button>
        </HomeFrame>
      );
    }
    return <HomeLoading />;
  }

  const blocked = matchBusy || pending !== null;

  return (
    <>
      {inviteOverlay}
      <PracticeSeedModal
        open={seedOpen}
        value={seedValue}
        error={seedError}
        pending={pending === "seed"}
        onChange={setSeedValue}
        onClose={closeSeed}
        onSubmit={() => void start(seedValue)}
      />
      <HomeFrame
        status={error ?? (rejoin ? "Finish or leave your match first." : null)}
        statusTone={error ? "danger" : "muted"}
      >
        <ModePanel
          title="Practice"
          image="practice"
          disabled={Boolean(rejoin) || blocked}
          pending={pending === "play"}
          onClick={() => void start()}
          corner={
            <button
              type="button"
              className="rounded-full bg-slate/80 p-1 text-[#e0b33a] shadow-[0_2px_12px_rgb(0_0_0_/_0.65)] hover:bg-slate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber disabled:pointer-events-none"
              aria-label={PRACTICE_SEED_OPEN}
              disabled={Boolean(rejoin) || blocked}
              onClick={openSeed}
            >
              <SeedIcon className="size-7" />
            </button>
          }
        />
        <ModePanel
          title="Versus"
          description={rejoin ? "Return to your match" : undefined}
          image="versus"
          href={rejoin ? `/match/${rejoin.matchId}` : undefined}
          disabled={blocked}
          pending={pending === "versus"}
          onClick={rejoin ? undefined : () => void versus()}
        />
      </HomeFrame>
    </>
  );
}
