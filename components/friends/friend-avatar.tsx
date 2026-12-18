import { avatarIconSrc } from "@/lib/avatars/catalog";
import { friendPresence } from "@/lib/friends/rules";
import { cn } from "@/lib/utils";

export function OnlineDot({
  online,
  busy = false,
  className,
}: {
  online: boolean;
  busy?: boolean;
  className?: string;
}) {
  const state = friendPresence(online, busy);
  return (
    <span
      className={cn(
        "block size-2 shrink-0 rounded-full",
        state === "online"
          ? "bg-p1"
          : state === "busy"
            ? "bg-amber"
            : "bg-muted-foreground/50",
        className,
      )}
      aria-label={
        state === "online" ? "Online" : state === "busy" ? "Busy" : "Offline"
      }
    />
  );
}

export function FriendAvatar({
  avatarId,
  online,
  busy = false,
}: {
  avatarId: string;
  online?: boolean;
  busy?: boolean;
}) {
  return (
    <span className="relative size-8 shrink-0">
      <img
        src={avatarIconSrc(avatarId)}
        alt=""
        className="size-full rounded-full object-cover"
      />
      {online === undefined ? null : (
        <OnlineDot
          online={online}
          busy={busy}
          className="absolute right-0 bottom-0 size-2.5 ring-2 ring-slate"
        />
      )}
    </span>
  );
}
