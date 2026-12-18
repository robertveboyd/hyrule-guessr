"use server";

import { eq } from "drizzle-orm";

import { requireExclusiveSession } from "@/lib/auth/check-exclusive-session";
import { isAvatarId, type AvatarId } from "@/lib/avatars/catalog";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export type SetAvatarResult =
  | { ok: true; avatarId: AvatarId }
  | { ok: false; code: "forbidden" | "invalid" };

export async function setAvatarAction(
  clientSessionId: string | null,
  avatarId: string,
): Promise<SetAvatarResult> {
  if (!isAvatarId(avatarId)) return { ok: false, code: "invalid" };
  const exclusive = await requireExclusiveSession(clientSessionId);
  if (!exclusive) return { ok: false, code: "forbidden" };
  await db.update(users).set({ avatarId }).where(eq(users.id, exclusive.id));
  return { ok: true, avatarId };
}
