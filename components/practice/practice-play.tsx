"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { PracticeStarting } from "@/components/lobby/home-idle-actions";
import { useFineHover } from "@/components/map/use-fine-hover";
import {
  LobbyShell,
  StatusLine,
  lobbyCtaClassName,
} from "@/components/lobby/lobby-shell";
import { StillFrame } from "@/components/practice/still-frame";
import { LeaveMenu } from "@/components/practice/leave-menu";
import { RoundTimer } from "@/components/practice/round-timer";
import { SeedIcon } from "@/components/practice/seed-icon";
import { Button } from "@/components/ui/button";
import { sendToLogin } from "@/lib/auth/send-to-login";
import { readSessionId } from "@/lib/auth/session-storage";
import type { GamePoint } from "@/lib/game/crs";
import { SP_LOCK_IN_GRACE_MS } from "@/lib/game/practice";
import { SCORE_MAX } from "@/lib/game/score";
import {
  abandonPracticeAction,
  continuePracticeAction,
  finishPracticeAction,
  loadPracticeAction,
  submitPracticeGuessAction,
} from "@/lib/practice/actions";
import {
  formatRevealDistance,
  mapEnlargeHint,
  PRACTICE_SEED_SUMMARY,
  practiceRevealContinueLabel,
  timedMissHint,
} from "@/lib/practice/copy";
import {
  PRACTICE_UNEXPECTED_MESSAGE,
  practiceErrorMessage,
} from "@/lib/practice/error-copy";
import type { PlayDto } from "@/lib/practice/types";
import { cn } from "@/lib/utils";

const GuessMap = dynamic(
  () => import("@/components/map/guess-map").then((mod) => mod.GuessMap),
  {
    ssr: false,
    loading: () => (
      <div
        className="absolute right-3 bottom-3 z-20 h-40 w-52 rounded-md border border-amber/40 bg-hud sm:h-48 sm:w-72"
        aria-hidden
      />
    ),
  },
);

function formatHudMeters(meters: number | null) {
  return meters === null ? "—" : `${meters.toLocaleString("en-US")} m`;
}

export function PracticePlay() {
  const router = useRouter();
  const fineHover = useFineHover();
  const [play, setPlay] = useState<PlayDto | null>(null);
  const [pin, setPin] = useState<GamePoint | null>(null);
  const [hovered, setHovered] = useState(false);
  const [sticky, setSticky] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const playRef = useRef(play);
  const pinRef = useRef(pin);
  const pendingRef = useRef(false);
  const aliveRef = useRef(true);
  const expireRetryRef = useRef<number | null>(null);
  const roundKeyRef = useRef<string | null>(null);
  const swallowGuessRef = useRef(false);

  useEffect(() => {
    playRef.current = play;
  }, [play]);

  useEffect(() => {
    pinRef.current = pin;
  }, [pin]);

  const clearExpireRetry = useCallback(() => {
    if (expireRetryRef.current === null) return;
    window.clearTimeout(expireRetryRef.current);
    expireRetryRef.current = null;
  }, []);

  const applyPlay = useCallback((next: PlayDto) => {
    if (next.phase === "guessing") {
      const key = `${next.runId}:${next.roundIndex}`;
      if (roundKeyRef.current !== key) {
        roundKeyRef.current = key;
        setPin(null);
        setSticky(false);
        setHovered(false);
      }
    } else {
      roundKeyRef.current = null;
      clearExpireRetry();
    }
    setPlay(next);
  }, [clearExpireRetry]);

  const fail = useCallback(
    (code: Parameters<typeof practiceErrorMessage>[0]) => {
      if (code === "forbidden") {
        sendToLogin();
        return;
      }
      if (code === "no-run") {
        router.replace("/");
        return;
      }
      setMessage(practiceErrorMessage(code));
    },
    [router],
  );

  const consumePlay = useCallback(
    (
      result: Awaited<ReturnType<typeof loadPracticeAction>>,
      cancelled?: boolean,
    ) => {
      if (cancelled || !aliveRef.current) return;
      if (!result.ok) {
        fail(result.code);
        return;
      }
      applyPlay(result.data);
    },
    [applyPlay, fail],
  );

  const requestPlay = useCallback(() => {
    setMessage(null);
    return loadPracticeAction(readSessionId())
      .then((result) => consumePlay(result))
      .catch(() => {
        if (aliveRef.current) {
          setMessage(PRACTICE_UNEXPECTED_MESSAGE);
        }
      });
  }, [consumePlay]);

  useEffect(() => {
    aliveRef.current = true;
    let cancelled = false;
    void loadPracticeAction(readSessionId())
      .then((result) => consumePlay(result, cancelled))
      .catch(() => {
        if (!cancelled) {
          setMessage(PRACTICE_UNEXPECTED_MESSAGE);
        }
      });
    return () => {
      cancelled = true;
      aliveRef.current = false;
      clearExpireRetry();
    };
  }, [clearExpireRetry, consumePlay]);

  const reloadExpired = useCallback(() => {
    const apply = (
      result: Awaited<ReturnType<typeof loadPracticeAction>>,
      retry: boolean,
    ) => {
      consumePlay(result);
      if (!aliveRef.current || !result.ok) return;
      if (result.data.phase !== "guessing" || !retry) return;
      clearExpireRetry();
      expireRetryRef.current = window.setTimeout(() => {
        expireRetryRef.current = null;
        void loadPracticeAction(readSessionId())
          .then((next) => apply(next, false))
          .catch(() => {
            if (aliveRef.current) {
              setMessage(PRACTICE_UNEXPECTED_MESSAGE);
            }
          });
      }, SP_LOCK_IN_GRACE_MS);
    };
    void loadPracticeAction(readSessionId())
      .then((result) => apply(result, true))
      .catch(() => {
        if (aliveRef.current) {
          setMessage(PRACTICE_UNEXPECTED_MESSAGE);
        }
      });
  }, [clearExpireRetry, consumePlay]);

  const runMutation = useCallback(async (work: () => Promise<void>) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setMessage(null);
    try {
      await work();
    } catch {
      setMessage(PRACTICE_UNEXPECTED_MESSAGE);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, []);

  const lockIn = useCallback(async () => {
    const currentPin = pinRef.current;
    if (!currentPin) return;
    await runMutation(async () => {
      const result = await submitPracticeGuessAction(
        readSessionId(),
        currentPin.x,
        currentPin.z,
      );
      if (!result.ok) {
        fail(result.code);
        return;
      }
      applyPlay(result.data);
    });
  }, [applyPlay, fail, runMutation]);

  const continueRun = useCallback(async () => {
    await runMutation(async () => {
      const result = await continuePracticeAction(readSessionId());
      if (!result.ok) {
        fail(result.code);
        return;
      }
      applyPlay(result.data);
    });
  }, [applyPlay, fail, runMutation]);

  async function leave() {
    await runMutation(async () => {
      const result = await abandonPracticeAction(readSessionId());
      if (!result.ok) {
        fail(result.code);
        return;
      }
      router.push("/");
    });
  }

  async function done() {
    await runMutation(async () => {
      const result = await finishPracticeAction(readSessionId());
      if (!result.ok) {
        fail(result.code);
        return;
      }
      router.push("/");
    });
  }

  const placePin = useCallback((point: GamePoint) => {
    if (swallowGuessRef.current) return;
    setPin(point);
  }, []);

  const activateMap = useCallback(() => {
    swallowGuessRef.current = true;
    setSticky(true);
    window.setTimeout(() => {
      swallowGuessRef.current = false;
    }, 0);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable=true]")
      ) {
        return;
      }
      const phase = playRef.current?.phase;
      if (event.key === "m" || event.key === "M") {
        if (phase !== "guessing") return;
        event.preventDefault();
        setSticky((open) => !open);
        return;
      }
      if (event.key !== " " && event.code !== "Space") return;
      if (target instanceof HTMLElement && target.closest("button")) return;
      if (phase === "guessing") {
        event.preventDefault();
        void lockIn();
        return;
      }
      if (phase === "reveal") {
        event.preventDefault();
        void continueRun();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [continueRun, lockIn]);

  if (!play) {
    if (!message) return <PracticeStarting />;
    return (
      <LobbyShell pinned>
        <StatusLine tone="danger">{message}</StatusLine>
        <Button
          type="button"
          className={lobbyCtaClassName}
          onClick={() => void requestPlay()}
        >
          Retry
        </Button>
        <button
          type="button"
          className="text-sm text-muted-foreground hover:text-foreground"
          onClick={() => router.push("/")}
        >
          Home
        </button>
      </LobbyShell>
    );
  }

  if (play.phase === "summary") {
    const bestScore = Math.max(0, ...play.rounds.map((round) => round.score));
    return (
      <LobbyShell title="Practice complete" pinned>
        {play.mode === "timed" ? (
          <p className="text-sm text-muted-foreground">Timed</p>
        ) : null}
        <p className="font-heading text-5xl leading-none tabular-nums">
          {play.total.toLocaleString("en-US")}
          <span className="text-xl text-muted-foreground">
            {" "}
            / {play.totalMax.toLocaleString("en-US")}
          </span>
        </p>
        <div className="w-full max-w-sm overflow-hidden rounded-md border border-amber/40 bg-hud">
          <table className="w-full text-sm">
            <thead>
              <tr className="font-heading text-[0.65rem] uppercase tracking-[0.14em] text-foreground/70">
                <th className="px-3 py-2 text-left font-normal">Round</th>
                <th className="px-3 py-2 text-right font-normal">Score</th>
                <th className="px-3 py-2 text-right font-normal">Distance</th>
              </tr>
            </thead>
            <tbody>
              {play.rounds.map((round) => {
                const best = bestScore > 0 && round.score === bestScore;
                return (
                  <tr
                    key={round.roundIndex}
                    className="border-t border-amber/20"
                  >
                    <td className="px-3 py-2.5 tabular-nums">
                      {round.roundIndex}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2.5 text-right tabular-nums",
                        best ? "text-amber" : null,
                        round.score === 0 ? "text-muted-foreground" : null,
                      )}
                    >
                      {round.score.toLocaleString("en-US")}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                      {formatHudMeters(round.distanceMeters)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p
          className="flex items-center gap-2 font-heading text-sm tracking-[0.14em] text-[#e0b33a]"
          aria-label={`${PRACTICE_SEED_SUMMARY} ${play.seed}`}
        >
          <SeedIcon className="size-6" />
          <span className="tabular-nums tracking-[0.18em]">{play.seed}</span>
        </p>
        {message ? (
          <p className="text-center text-sm text-danger" aria-live="polite">
            {message}
          </p>
        ) : null}
        <Button
          type="button"
          className={lobbyCtaClassName}
          disabled={pending}
          onClick={() => void done()}
        >
          Done
        </Button>
      </LobbyShell>
    );
  }

  const guessing = play.phase === "guessing";
  const guessPoint = guessing ? pin : play.guess;
  const truthPoint = guessing ? null : play.truth;
  const expanded = !guessing || sticky || (fineHover && hovered);
  const mapInteractive = guessing && (expanded || fineHover);
  const missHint = guessing
    ? null
    : timedMissHint({
        mode: play.mode,
        distanceMeters: play.distanceMeters,
      });
  return (
    <div className="relative h-svh overflow-hidden bg-black">
      <div
        className="absolute inset-0"
        onClick={() => {
          setSticky(false);
          setHovered(false);
        }}
      >
        <StillFrame src={play.imageUrl} />
      </div>

      <LeaveMenu pending={pending} onLeave={() => void leave()} />

      <div className="pointer-events-none absolute top-3 right-3 z-30 flex items-start gap-4 rounded-md border border-amber/40 bg-hud px-3 py-1.5">
        <div className="w-14 text-right">
          <p className="font-heading text-[0.65rem] leading-none uppercase tracking-[0.14em] text-foreground/70">
            Round
          </p>
          <p className="mt-1 font-heading text-xl leading-tight tabular-nums text-foreground">
            {play.roundIndex}/{play.roundCount}
          </p>
        </div>
        <div className="w-24 text-right">
          <p className="font-heading text-[0.65rem] leading-none uppercase tracking-[0.14em] text-foreground/70">
            Total
          </p>
          <p className="mt-1 font-heading text-xl leading-tight tabular-nums whitespace-nowrap text-foreground">
            {play.total.toLocaleString("en-US")}
          </p>
        </div>
        {guessing && play.mode === "timed" ? (
          <div className="w-14 text-right">
            <p className="font-heading text-[0.65rem] leading-none uppercase tracking-[0.14em] text-foreground/70">
              Time
            </p>
            <RoundTimer
              key={play.endsAt ?? "timed"}
              endsAt={play.endsAt}
              onExpire={reloadExpired}
              className="mt-1 text-xl leading-tight tabular-nums"
            />
          </div>
        ) : null}
      </div>

      {message ? (
        <p className="absolute top-16 right-3 left-3 z-30 text-center text-sm text-danger drop-shadow-[0_1px_8px_rgb(0_0_0_/_0.85)]">
          {message}
        </p>
      ) : null}

      <GuessMap
        guess={guessPoint}
        truth={truthPoint}
        interactive={mapInteractive}
        expanded={expanded}
        className={
          guessing
            ? undefined
            : "h-[min(38rem,calc(100%-5.75rem))] w-[min(40rem,calc(100%-1.5rem))] sm:w-[min(40rem,58vw)]"
        }
        onGuess={placePin}
        onPointerEnter={
          fineHover && guessing ? () => setHovered(true) : undefined
        }
        onPointerLeave={
          fineHover && guessing ? () => setHovered(false) : undefined
        }
        onActivate={
          !fineHover && guessing && !expanded ? activateMap : undefined
        }
        enlargeHint={guessing && !expanded ? mapEnlargeHint(fineHover) : null}
        footer={
          guessing ? (
            pin ? (
              <Button
                type="button"
                className="w-full"
                disabled={pending}
                onClick={() => void lockIn()}
              >
                Guess
              </Button>
            ) : null
          ) : (
            <>
              <div className="px-1 pt-0.5 text-center">
                <p className="font-heading text-2xl leading-none tabular-nums">
                  {play.score.toLocaleString("en-US")}
                  <span className="text-base text-muted-foreground">
                    {" "}
                    / {SCORE_MAX.toLocaleString("en-US")}
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatRevealDistance(play.distanceMeters)}
                </p>
              </div>
              {missHint ? (
                <p className="text-center text-xs text-danger">{missHint}</p>
              ) : null}
              <Button
                type="button"
                className="w-full"
                disabled={pending}
                onClick={() => void continueRun()}
              >
                {practiceRevealContinueLabel(play.roundIndex, play.roundCount)}
              </Button>
            </>
          )
        }
      />
    </div>
  );
}
