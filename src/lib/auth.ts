import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export const DEMO_COOKIE_NAME = "mnemosyne_demo";

export interface AppUser {
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
  mode: "supabase" | "demo";
}

export async function getCurrentUser() {
  const supabase = await createServerSupabaseClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      return {
        id: user.id,
        email: user.email || "",
        user_metadata: user.user_metadata || {},
        mode: "supabase",
      } satisfies AppUser;
    }
  }

  const cookieStore = await cookies();
  const isDemo = cookieStore.get(DEMO_COOKIE_NAME)?.value === "1";

  if (!isDemo) {
    return null;
  }

  return {
    id: "demo-player",
    email: "demo@mnemosyne.local",
    user_metadata: {
      full_name: "Demo Investigator",
      preferred_username: "Sleepless Witness",
      pronouns: "they/them",
    },
    mode: "demo",
  } satisfies AppUser;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  return user;
}
