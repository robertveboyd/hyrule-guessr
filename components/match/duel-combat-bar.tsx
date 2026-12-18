"use client";

import { avatarIconSrc } from "@/lib/avatars/catalog";
import { MATCH_MULTIPLIER_STEP, MATCH_START_HEALTH } from "@/lib/game/match";
import { scoreGuess } from "@/lib/game/score";
import type { MatchSnapshot } from "@/lib/match/protocol";
import { cn } from "@/lib/utils";

export function formatMultiplier(value: number | null | undefined) {
  if (value == null) return "1×";
  const label = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return `${label}×`;
}

function formatMeters(meters: number | null) {
  return meters == null ? "—" : `${meters.toLocaleString("en-US")} m`;
}

function seatSide(
  snapshot: MatchSnapshot,
  you: "a" | "b" | "observer",
  side: "left" | "right",
) {
  const youOnLeft = you !== "b";
  const isA = side === "left" ? youOnLeft : !youOnLeft;
  const seat = isA ? snapshot.playerA : snapshot.playerB;
  const key = isA ? ("a" as const) : ("b" as const);
  return { seat, key, isYou: you === key };
}

function roundDistance(snapshot: MatchSnapshot, key: "a" | "b") {
  const reveal = snapshot.reveal;
  if (!reveal) return null;
  const guess = key === "a" ? reveal.guessA : reveal.guessB;
  if (!guess) return null;
  return scoreGuess(guess, reveal.truth).distanceMeters;
}

export function DuelCombatBar({
  snapshot,
  you,
  layout = "overlay",
}: {
  snapshot: MatchSnapshot;
  you: "a" | "b" | "observer";
  layout?: "overlay" | "band";
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2",
        layout === "overlay"
          ? "pointer-events-none absolute inset-x-3 bottom-3 z-30"
          : "relative w-full shrink-0 px-3 pb-3",
      )}
    >
      <DuelFighterCard snapshot={snapshot} you={you} side="left" tone="p1" />
      <DuelFighterCard snapshot={snapshot} you={you} side="right" tone="p2" />
    </div>
  );
}

function DuelFighterCard({
  snapshot,
  you,
  side,
  tone,
}: {
  snapshot: MatchSnapshot;
  you: "a" | "b" | "observer";
  side: "left" | "right";
  tone: "p1" | "p2";
}) {
  const { seat, key, isYou } = seatSide(snapshot, you, side);
  const reveal = snapshot.reveal;
  const health = seat.health ?? 0;
  const pct = Math.max(0, Math.min(100, (health / MATCH_START_HEALTH) * 100));
  const score = reveal ? (key === "a" ? reveal.scoreA : reveal.scoreB) : null;
  const distance = roundDistance(snapshot, key);
  const roundFx =
    snapshot.phase === "betweenRounds" || snapshot.phase === "scoring";
  const tookHit = Boolean(
    roundFx && reveal && reveal.loser === key && reveal.damage > 0,
  );
  const gainedMult = Boolean(
    roundFx && reveal && (reveal.loser == null || reveal.loser !== key),
  );
  const guessing =
    snapshot.phase === "playing" || snapshot.phase === "grace";
  const reconnecting = guessing && !reveal && !seat.connected;
  const guessed = guessing && !reveal && seat.locked;

  const name = isYou ? "You" : (seat.username ?? (key === "a" ? "A" : "B"));
  const toneText = tone === "p1" ? "text-p1" : "text-p2";

  return (
    <div
      className={cn(
        "relative flex h-[4.25rem] items-center gap-2 rounded-md border bg-hud/95 py-2 pr-3 pl-2",
        tone === "p1" ? "border-p1/40" : "border-p2/40",
        tookHit && "border-danger/70",
      )}
    >
      {tookHit ? (
        <p className="absolute -top-2 right-2 rounded-md bg-danger px-1.5 py-0.5 font-heading text-xs text-white">
          −{reveal?.damage}
        </p>
      ) : null}
      {seat.userId ? (
        <img
          src={avatarIconSrc(seat.avatarId)}
          alt=""
          className="size-12 shrink-0 rounded-full object-cover"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate font-heading text-sm">{name}</p>
          <p className={cn("shrink-0 text-sm tabular-nums", toneText)}>
            {formatMultiplier(seat.multiplier)}
            {gainedMult ? (
              <span className="ml-1 text-xs text-foreground/80">
                +{MATCH_MULTIPLIER_STEP.toFixed(1)}×
              </span>
            ) : null}
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-black/50">
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500 ease-out",
              health === 0 ? "bg-danger" : tone === "p1" ? "bg-p1" : "bg-p2",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex h-4 items-center justify-between gap-2 text-xs">
          <p className="tabular-nums text-foreground">{health}</p>
          {reveal ? (
            <p className="min-w-0 truncate text-muted-foreground">
              {score?.toLocaleString("en-US")} · {formatMeters(distance)}
            </p>
          ) : reconnecting && !guessed ? (
            <p className="text-danger">Reconnecting…</p>
          ) : guessed ? (
            <p className={toneText}>Guessed</p>
          ) : (
            <p className="sr-only">HP</p>
          )}
        </div>
      </div>
    </div>
  );
}
