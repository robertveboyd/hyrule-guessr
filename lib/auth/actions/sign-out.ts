"use server";

import { auth, signOut } from "@/lib/auth";
import { abandonPractice } from "@/lib/practice/engine";

export async function signOutAction() {
  const session = await auth();
  const userId = session?.user?.id;
  if (typeof userId === "string") {
    await abandonPractice(userId);
  }
  await signOut({ redirectTo: "/login" });
}