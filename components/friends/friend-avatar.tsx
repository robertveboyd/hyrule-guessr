import { friendPresence } from "@/lib/friends/rules";

export function OnlineDot({
  online,
  busy = false,
}: {
  online: boolean;
  busy?: boolean;
}) {
  const state = friendPresence(online, busy);
  return (
    <span
      className={`inline-block size-2 shrink-0 rounded-full ${
        state === "online"
          ? "bg-p1"
          : state === "busy"
            ? "bg-amber"
            : "bg-muted-foreground/50"
      }`}
      aria-label={
        state === "online" ? "Online" : state === "busy" ? "Busy" : "Offline"
      }
    />
  );
}
