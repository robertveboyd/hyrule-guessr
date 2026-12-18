import { eq } from "drizzle-orm";

import { SettingsForm } from "@/components/settings/settings-form";
import { resolveAvatarId } from "@/lib/avatars/catalog";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const row =
    typeof userId === "string"
      ? await db.query.users.findFirst({
          where: eq(users.id, userId),
          columns: { avatarId: true },
        })
      : null;

  return <SettingsForm initialAvatarId={resolveAvatarId(row?.avatarId)} />;
}
