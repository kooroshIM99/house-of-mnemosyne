import type { AppUser } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import { DemoRepository } from "@/lib/repository/demo-repository";
import { GameRepository } from "@/lib/repository/game-repository";
import type { GameDataRepository } from "@/lib/repository/types";

export async function getRepositoryForUser(user: AppUser): Promise<GameDataRepository> {
  if (user.mode === "demo") {
    return new DemoRepository();
  }

  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    throw new Error("Supabase unavailable.");
  }

  return new GameRepository(supabase);
}
