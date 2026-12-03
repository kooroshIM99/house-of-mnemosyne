import { campaign, getScene } from "@/lib/domain/campaign";
import type {
  MemoryCandidate,
  RunSnapshot,
  ValidatedTurnOutcome,
  WorldState,
} from "@/lib/domain/types";
import { getLLMConfig, hasLLMConfig } from "@/lib/env";
import { generateFallbackSummary, generateFallbackTurn } from "@/lib/game/fallback";
import { sanitizeMemoryCandidates } from "@/lib/game/memory";
import { callStructuredModel } from "@/lib/game/llm";
import { buildSummaryPrompts, buildTurnSystemPrompt, buildTurnUserPrompt } from "@/lib/game/prompts";
import { summaryOutputSchema, turnOutputSchema } from "@/lib/game/schemas";
import { validateTurnPayload } from "@/lib/game/rules";

export interface ResolvedTurn {
  outcome: ValidatedTurnOutcome;
  worldState: WorldState;
  recapSummary: string;
  memoryCandidates: MemoryCandidate[];
  previousResponseId: string | null;
}

function shouldCheckpoint(nextTurnCount: number, sceneChanged: boolean) {
  return sceneChanged || nextTurnCount % 5 === 0 || nextTurnCount % 20 === 0;
}

export async function resolveTurn(snapshot: RunSnapshot, playerInput: string) {
  const currentScene = getScene(snapshot.run.currentSceneId);
  const llmConfig = hasLLMConfig() ? getLLMConfig() : null;
  const forceFallback = snapshot.profile.id === "demo-player";
  let turnResult:
    | { data: ReturnType<typeof turnOutputSchema.parse>; responseId: string | null }
    | null = null;

  if (llmConfig && !forceFallback) {
    try {
      const structured = await callStructuredModel({
        model: llmConfig.modelName,
        schema: turnOutputSchema,
        schemaName: "turn_payload",
        systemPrompt: buildTurnSystemPrompt(currentScene, snapshot.profile),
        userPrompt: buildTurnUserPrompt(snapshot, playerInput),
        previousResponseId: snapshot.run.previousResponseId,
      });
      turnResult = { data: structured.data, responseId: structured.responseId };
    } catch {
      turnResult = null;
    }
  }

  const proposedTurn = turnResult?.data || generateFallbackTurn(snapshot, playerInput);

  const { outcome, worldState } = validateTurnPayload(
    snapshot.run.currentSceneId,
    snapshot.worldState,
    proposedTurn,
  );

  const nextTurnCount = snapshot.run.turnCount + 1;
  const sceneChanged = outcome.resultingSceneId !== snapshot.run.currentSceneId;
  const nextScene = getScene(outcome.resultingSceneId);
  let recapSummary = snapshot.run.recapSummary;
  let memoryCandidates = sanitizeMemoryCandidates(
    outcome.memoryCandidates,
    currentScene.id,
  );

  if (shouldCheckpoint(nextTurnCount, sceneChanged)) {
    if (llmConfig && !forceFallback) {
      try {
        const summaryPrompts = buildSummaryPrompts({
          scene: nextScene,
          profile: snapshot.profile,
          currentRecap: snapshot.run.recapSummary,
          recentTurns: snapshot.recentTurns.map((turn) => ({
            playerInput: turn.playerInput,
            narration: turn.narration,
          })),
          currentNarration: outcome.narration,
        });

        const summaryResult = await callStructuredModel({
          model: llmConfig.supportModelName,
          schema: summaryOutputSchema,
          schemaName: "summary_payload",
          systemPrompt: summaryPrompts.systemPrompt,
          userPrompt: summaryPrompts.userPrompt,
        });

        recapSummary = summaryResult.data.recapSummary;
        memoryCandidates = sanitizeMemoryCandidates(
          [...memoryCandidates, ...summaryResult.data.memoryCandidates],
          nextScene.id,
        );
      } catch {
        const fallbackSummary = generateFallbackSummary(snapshot, outcome.narration);
        recapSummary = fallbackSummary.recapSummary;
        memoryCandidates = sanitizeMemoryCandidates(
          [...memoryCandidates, ...fallbackSummary.memoryCandidates],
          nextScene.id,
        );
      }
    } else {
      const fallbackSummary = generateFallbackSummary(snapshot, outcome.narration);
      recapSummary = fallbackSummary.recapSummary;
      memoryCandidates = sanitizeMemoryCandidates(
        [...memoryCandidates, ...fallbackSummary.memoryCandidates],
        nextScene.id,
      );
    }
  }

  return {
    outcome,
    worldState,
    recapSummary,
    memoryCandidates,
    previousResponseId:
      sceneChanged || nextTurnCount % 20 === 0 ? null : turnResult?.responseId || null,
  } satisfies ResolvedTurn;
}

export function buildRunCompletionCopy(outcome: ValidatedTurnOutcome) {
  if (!outcome.endingTrigger) {
    return null;
  }

  return campaign.endings[outcome.endingTrigger];
}
