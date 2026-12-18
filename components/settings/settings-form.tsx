"use client";

import { useRef, useState } from "react";
import { Check } from "lucide-react";

import { AccountMenu } from "@/components/lobby/account-menu";
import { setAvatarAction } from "@/lib/avatars/actions";
import {
  AVATAR_IDS,
  avatarIconSrc,
  avatarLabel,
  type AvatarId,
} from "@/lib/avatars/catalog";
import { sendToLogin } from "@/lib/auth/send-to-login";
import { readSessionId } from "@/lib/auth/session-storage";
import { cn } from "@/lib/utils";

export function SettingsForm({ initialAvatarId }: { initialAvatarId: AvatarId }) {
  const [selected, setSelected] = useState(initialAvatarId);
  const [message, setMessage] = useState<string | null>(null);
  const savedId = useRef(initialAvatarId);
  const desiredId = useRef(initialAvatarId);
  const saving = useRef(false);

  async function choose(avatarId: AvatarId) {
    if (avatarId === selected) return;
    desiredId.current = avatarId;
    setSelected(avatarId);
    setMessage(null);
    if (saving.current) return;
    saving.current = true;
    try {
      while (desiredId.current !== savedId.current) {
        const next = desiredId.current;
        let result: Awaited<ReturnType<typeof setAvatarAction>>;
        try {
          result = await setAvatarAction(readSessionId(), next);
        } catch {
          if (desiredId.current !== next) continue;
          desiredId.current = savedId.current;
          setSelected(savedId.current);
          setMessage("Could not save that avatar.");
          break;
        }
        if (!result.ok) {
          if (desiredId.current !== next) continue;
          desiredId.current = savedId.current;
          setSelected(savedId.current);
          if (result.code === "forbidden") {
            sendToLogin();
            break;
          }
          setMessage("Could not save that avatar.");
          break;
        }
        savedId.current = result.avatarId;
        if (desiredId.current === result.avatarId) setSelected(result.avatarId);
      }
    } finally {
      saving.current = false;
    }
  }

  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <AccountMenu showHome />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-16 pb-8">
        <h1 className="font-heading text-3xl">Avatar</h1>
        <div className="mt-8 grid grid-cols-3 gap-3">
          {AVATAR_IDS.map((id) => {
            const current = selected === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={avatarLabel(id)}
                aria-pressed={current}
                onClick={() => void choose(id)}
                className="group flex cursor-pointer flex-col items-center gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span
                  className={cn(
                    "relative rounded-full p-1",
                    current
                      ? "bg-amber shadow-[0_0_22px_rgb(224_160_26_/_0.55)]"
                      : "bg-transparent group-hover:bg-amber/50 group-focus-visible:bg-amber/50",
                  )}
                >
                  <span className="relative block size-20 overflow-hidden rounded-full">
                    <img
                      src={avatarIconSrc(id)}
                      alt=""
                      className={cn(
                        "size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100",
                        !current && "opacity-80 group-hover:opacity-100",
                      )}
                    />
                  </span>
                  {current ? (
                    <span className="absolute right-0 bottom-0 flex size-5 items-center justify-center rounded-full border-2 border-slate bg-amber text-primary-foreground">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "font-heading text-sm",
                    current
                      ? "text-amber"
                      : "text-muted-foreground group-hover:text-foreground",
                  )}
                >
                  {avatarLabel(id)}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-4 h-5 text-center text-sm text-danger" aria-live="polite">
          {message}
        </p>
      </div>
    </div>
  );
}
