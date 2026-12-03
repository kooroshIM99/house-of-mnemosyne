import { campaign } from "@/lib/domain/campaign";
import type {
  MemoryItem,
  PlayerProfile,
  RunSnapshot,
  SceneDefinition,
  WorldState,
} from "@/lib/domain/types";

function renderWorldState(worldState: WorldState) {
  return JSON.stringify(
    {
      clues: worldState.clues.map((clueId) => ({
        id: clueId,
        label: campaign.clues[clueId]?.label || clueId,
      })),
      inventory: worldState.inventory.map((itemId) => ({
        id: itemId,
        label: campaign.inventory[itemId]?.label || itemId,
      })),
      flags: worldState.flags,
      suspects: worldState.npcStates,
    },
    null,
    2,
  );
}

function renderMemories(memories: MemoryItem[]) {
  if (!memories.length) {
    return "No high-salience memories retrieved for this turn.";
  }

  return memories
    .map(
      (memory, index) =>
        `${index + 1}. ${memory.summary} [tags: ${memory.tags.join(", ")} | salience: ${memory.salience}]`,
    )
    .join("\n");
}

export function buildTurnSystemPrompt(scene: SceneDefinition, profile: PlayerProfile) {
  return [
    `You are the narrative engine for "${campaign.title}".`,
    "Write in second person, atmospheric but precise, with 2-4 short paragraphs.",
    "Never skip to unearned revelations. Only use clues, items, and flags that are allowed in the current scene.",
    "Treat the witness and suspects as morally complicated people, not puzzle props.",
    `Player alias: ${profile.alias || profile.displayName || "Investigator"}.`,
    `Current chapter: ${scene.chapter} - ${scene.title}.`,
    `Objective: ${scene.objective}.`,
    `Atmosphere: ${scene.atmosphere}.`,
    `Available clue IDs: ${scene.discoverableClues.join(", ") || "none"}.`,
    `Available inventory IDs: ${scene.discoverableInventory.join(", ") || "none"}.`,
    `Mutable flags: ${scene.mutableFlags.join(", ") || "none"}.`,
    `Allowed transitions: ${scene.allowedTransitions.join(", ") || "none"}.`,
    `Possible endings here: ${scene.endings?.map((ending) => ending.id).join(", ") || "none"}.`,
    "Return only schema-valid JSON.",
  ].join("\n");
}

export function buildTurnUserPrompt(snapshot: RunSnapshot, playerInput: string) {
  return [
    `Campaign premise: ${campaign.premise}`,
    `Current scene opening beat: ${snapshot.scene.openingBeat}`,
    `Scene hints: ${snapshot.scene.hintPool.join(" | ")}`,
    "",
    "Current world state:",
    renderWorldState(snapshot.worldState),
    "",
    "Recap summary:",
    snapshot.run.recapSummary,
    "",
    "Recent turns:",
    snapshot.recentTurns.length
      ? snapshot.recentTurns
          .map(
            (turn) =>
              `Player: ${turn.playerInput}\nNarration: ${turn.narration}\nOutcome: ${JSON.stringify(turn.structuredOutcome.worldUpdates)}`,
          )
          .join("\n\n")
      : "No prior turns. Start from the opening beat.",
    "",
    "Retrieved memories:",
    renderMemories(snapshot.retrievedMemories),
    "",
    `New player input: ${playerInput}`,
  ].join("\n");
}

export function buildSummaryPrompts(args: {
  scene: SceneDefinition;
  profile: PlayerProfile;
  currentRecap: string;
  recentTurns: { playerInput: string; narration: string }[];
  currentNarration: string;
}) {
  const systemPrompt = [
    `You compress narrative state for "${campaign.title}".`,
    "Preserve only durable facts, emotional stakes, and unresolved leads.",
    "Return valid JSON. The recapSummary should be 3-5 sentences.",
  ].join("\n");

  const userPrompt = [
    `Player alias: ${args.profile.alias || args.profile.displayName}`,
    `Scene: ${args.scene.title}`,
    `Current recap: ${args.currentRecap}`,
    "Recent turns:",
    args.recentTurns
      .map(
        (turn) =>
          `Player: ${turn.playerInput}\nNarration: ${turn.narration}`,
      )
      .join("\n\n"),
    "Newest narration:",
    args.currentNarration,
  ].join("\n");

  return { systemPrompt, userPrompt };
}
