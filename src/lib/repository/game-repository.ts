import type { AppUser } from "@/lib/auth";
import { campaign, getScene } from "@/lib/domain/campaign";
import { createInitialRecapSummary, createInitialWorldState } from "@/lib/domain/defaults";
import type {
  GameRun,
  GameTurn,
  MemoryItem,
  PlayerProfile,
  RunSnapshot,
  RunSummary,
  WorldState,
} from "@/lib/domain/types";
import { rankMemoriesLocally } from "@/lib/game/memory";
import type { CommitTurnArgs, GameDataRepository } from "@/lib/repository/types";
import type { ValidatedTurnOutcome } from "@/lib/domain/types";

function assertNoError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

function mapRun(row: Record<string, unknown>): GameRun {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    campaignId: row.campaign_id as string,
    currentSceneId: row.current_scene_id as string,
    status: row.status as GameRun["status"],
    endingId: (row.ending_id as GameRun["endingId"]) || null,
    previousResponseId: (row.previous_response_id as string | null) || null,
    turnCount: Number(row.turn_count || 0),
    recapSummary: (row.recap_summary as string) || createInitialRecapSummary(),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapWorldState(row: Record<string, unknown> | null): WorldState {
  if (!row) {
    return createInitialWorldState();
  }

  return {
    clues: (row.clues as string[]) || [],
    inventory: (row.inventory as string[]) || [],
    npcStates: (row.npc_states as WorldState["npcStates"]) || {},
    flags: (row.flags as WorldState["flags"]) || {},
  };
}

function mapTurn(row: Record<string, unknown>): GameTurn {
  return {
    id: row.id as string,
    runId: row.run_id as string,
    turnIndex: Number(row.turn_index),
    playerInput: row.player_input as string,
    narration: row.narration as string,
    structuredOutcome: row.structured_outcome as ValidatedTurnOutcome,
    createdAt: row.created_at as string,
  };
}

function mapMemory(row: Record<string, unknown>): MemoryItem {
  return {
    id: row.id as string,
    runId: row.run_id as string,
    summary: row.summary as string,
    tags: (row.tags as string[]) || [],
    relatedSceneId: (row.related_scene_id as string | null) || null,
    salience: Number(row.salience || 1),
    status: row.status as MemoryItem["status"],
    createdAt: row.created_at as string,
  };
}

export class GameRepository implements GameDataRepository {
  constructor(private readonly supabase: NonNullable<Awaited<ReturnType<typeof import("@/lib/supabase/server").createServerSupabaseClient>>>) {}

  async ensureProfile(user: AppUser) {
    const payload = {
      id: user.id,
      display_name:
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Casekeeper",
      alias:
        user.user_metadata?.preferred_username ||
        user.user_metadata?.user_name ||
        "The Sleepless Witness",
      pronouns: user.user_metadata?.pronouns || "unspecified",
    };

    const { error } = await this.supabase.from("profiles").upsert(payload);
    assertNoError(error);

    const { data, error: profileError } = await this.supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    assertNoError(profileError);

    return {
      id: data.id as string,
      email: user.email || "",
      displayName: data.display_name as string,
      alias: data.alias as string,
      pronouns: data.pronouns as string,
      createdAt: data.created_at as string,
    } satisfies PlayerProfile;
  }

  async listRuns(userId: string) {
    const { data, error } = await this.supabase
      .from("runs")
      .select("id, status, current_scene_id, turn_count, updated_at, ending_id")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    assertNoError(error);

    return (data || []).map(
      (row) =>
        ({
          id: row.id as string,
          status: row.status as RunSummary["status"],
          currentSceneId: row.current_scene_id as string,
          turnCount: Number(row.turn_count || 0),
          updatedAt: row.updated_at as string,
          endingId: (row.ending_id as RunSummary["endingId"]) || null,
        }) satisfies RunSummary,
    );
  }

  async createRun(userId: string) {
    const { data, error } = await this.supabase
      .from("runs")
      .insert({
        user_id: userId,
        campaign_id: campaign.id,
        current_scene_id: campaign.startSceneId,
        status: "active",
        recap_summary: createInitialRecapSummary(),
      })
      .select("*")
      .single();
    assertNoError(error);

    const run = mapRun(data);
    const initialWorldState = createInitialWorldState();
    const { error: worldError } = await this.supabase.from("world_state").insert({
      run_id: run.id,
      clues: initialWorldState.clues,
      inventory: initialWorldState.inventory,
      npc_states: initialWorldState.npcStates,
      flags: initialWorldState.flags,
    });
    assertNoError(worldError);

    return run;
  }

  async archiveRun(userId: string, runId: string) {
    const { error } = await this.supabase
      .from("runs")
      .update({ status: "archived" })
      .eq("id", runId)
      .eq("user_id", userId);
    assertNoError(error);
  }

  async getRunSnapshot(profile: PlayerProfile, userId: string, runId: string) {
    const { data: runRow, error: runError } = await this.supabase
      .from("runs")
      .select("*")
      .eq("id", runId)
      .eq("user_id", userId)
      .single();
    assertNoError(runError);

    const run = mapRun(runRow);

    const [{ data: worldRow, error: worldError }, { data: turnRows, error: turnError }, { data: memoryRows, error: memoryError }] =
      await Promise.all([
        this.supabase
          .from("world_state")
          .select("*")
          .eq("run_id", runId)
          .single(),
        this.supabase
          .from("turns")
          .select("*")
          .eq("run_id", runId)
          .order("turn_index", { ascending: false })
          .limit(6),
        this.supabase
          .from("memory_items")
          .select("*")
          .eq("run_id", runId)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);

    assertNoError(worldError);
    assertNoError(turnError);
    assertNoError(memoryError);

    const worldState = mapWorldState(worldRow as Record<string, unknown>);
    const recentTurns = ((turnRows || []) as Record<string, unknown>[])
      .map(mapTurn)
      .reverse();
    const memoryTimeline = ((memoryRows || []) as Record<string, unknown>[]).map(mapMemory);
    const scene = getScene(run.currentSceneId);

    return {
      profile,
      run,
      worldState,
      recentTurns,
      memoryTimeline,
      retrievedMemories: [],
      scene,
      suggestions: scene.suggestionPool.slice(0, 3),
    } satisfies RunSnapshot;
  }

  async rankRelevantMemories(snapshot: RunSnapshot, query: string) {
    const contextualTags = [
      snapshot.scene.id,
      ...snapshot.worldState.clues,
      ...snapshot.worldState.inventory,
    ];

    const { data, error } = await this.supabase.rpc("rank_run_memories", {
      p_run_id: snapshot.run.id,
      p_query: query,
      p_tags: contextualTags,
      p_limit: 5,
    });

    if (error || !Array.isArray(data)) {
      return rankMemoriesLocally(snapshot.memoryTimeline, query, contextualTags, 5);
    }

    return (data as Record<string, unknown>[]).map(mapMemory);
  }

  async commitTurn(args: CommitTurnArgs) {
    const { error } = await this.supabase.rpc("commit_turn", {
      p_run_id: args.runId,
      p_turn_index: args.turnIndex,
      p_player_input: args.playerInput,
      p_narration: args.outcome.narration,
      p_structured_outcome: args.outcome,
      p_current_scene_id: args.outcome.resultingSceneId,
      p_status: args.outcome.runStatus,
      p_ending_id: args.outcome.endingTrigger,
      p_previous_response_id: args.previousResponseId,
      p_recap_summary: args.recapSummary,
      p_clues: args.worldState.clues,
      p_inventory: args.worldState.inventory,
      p_npc_states: args.worldState.npcStates,
      p_flags: args.worldState.flags,
      p_memories: args.memoryCandidates,
    });
    assertNoError(error);
  }
}
