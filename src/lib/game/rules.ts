import { campaign, getScene } from "@/lib/domain/campaign";
import type {
  ProposedTurnPayload,
  SceneDefinition,
  ValidatedTurnOutcome,
  WorldState,
} from "@/lib/domain/types";
import { clampNumber, dedupeStrings } from "@/lib/utils";

export interface ValidatedTurnResult {
  outcome: ValidatedTurnOutcome;
  worldState: WorldState;
}

function isTransitionAllowed(scene: SceneDefinition, targetSceneId: string, flags: WorldState["flags"]) {
  if (!scene.allowedTransitions.includes(targetSceneId)) {
    return false;
  }

  const requiredFlags = scene.transitionRequirements[targetSceneId] || [];
  return requiredFlags.every((flag) => Boolean(flags[flag]));
}

function fallbackNarration(scene: SceneDefinition) {
  return `${scene.openingBeat} The house resists certainty, so the next move has to be earned.`;
}

export function applyWorldUpdates(
  currentScene: SceneDefinition,
  currentState: WorldState,
  updates: ProposedTurnPayload["worldUpdates"],
) {
  const cluesAdded = dedupeStrings(updates.cluesAdded).filter(
    (clueId) =>
      currentScene.discoverableClues.includes(clueId) &&
      !currentState.clues.includes(clueId) &&
      clueId in campaign.clues,
  );
  const inventoryAdded = dedupeStrings(updates.inventoryAdded).filter(
    (itemId) =>
      currentScene.discoverableInventory.includes(itemId) &&
      !currentState.inventory.includes(itemId) &&
      itemId in campaign.inventory,
  );
  const flagsSet = dedupeStrings(updates.flagsSet).filter((flag) =>
    currentScene.mutableFlags.includes(flag),
  );

  const npcStates = Object.fromEntries(
    Object.entries(currentState.npcStates).map(([key, suspect]) => {
      const delta = updates.suspectTrustDeltas[key] ?? 0;
      const nextNotes = dedupeStrings([
        ...suspect.notes,
        ...(updates.suspectNotes[key] || []),
      ]).slice(-6);

      return [
        key,
        {
          ...suspect,
          trust: clampNumber(suspect.trust + delta, -5, 5),
          notes: nextNotes,
        },
      ];
    }),
  );

  return {
    nextState: {
      clues: [...currentState.clues, ...cluesAdded],
      inventory: [...currentState.inventory, ...inventoryAdded],
      flags: {
        ...currentState.flags,
        ...Object.fromEntries(flagsSet.map((flag) => [flag, true])),
      },
      npcStates,
    } satisfies WorldState,
    normalizedUpdates: {
      cluesAdded,
      inventoryAdded,
      flagsSet,
      suspectNotes: Object.fromEntries(
        Object.entries(updates.suspectNotes).map(([key, notes]) => [
          key,
          dedupeStrings(notes).slice(0, 3),
        ]),
      ),
      suspectTrustDeltas: Object.fromEntries(
        Object.entries(updates.suspectTrustDeltas).map(([key, value]) => [
          key,
          clampNumber(value, -2, 2),
        ]),
      ),
    },
  };
}

export function validateTurnPayload(
  currentSceneId: string,
  currentState: WorldState,
  proposed: ProposedTurnPayload,
): ValidatedTurnResult {
  const currentScene = getScene(currentSceneId);
  const { nextState, normalizedUpdates } = applyWorldUpdates(
    currentScene,
    currentState,
    proposed.worldUpdates,
  );

  const requestedScene = proposed.sceneTransition?.trim() || null;
  const sceneTransition =
    requestedScene && isTransitionAllowed(currentScene, requestedScene, nextState.flags)
      ? requestedScene
      : null;
  const sceneAfterTransition = sceneTransition ? getScene(sceneTransition) : currentScene;

  const ending =
    proposed.endingTrigger &&
    currentScene.endings?.some(
      (candidate) =>
        candidate.id === proposed.endingTrigger &&
        candidate.requires.every((flag) => Boolean(nextState.flags[flag])),
    )
      ? proposed.endingTrigger
      : null;

  const nextFlags = {
    ...nextState.flags,
    ...(sceneTransition ? { [`visited:${sceneTransition}`]: true } : null),
  };

  const runStatus = ending ? "completed" : "active";

  return {
    outcome: {
      narration:
        proposed.narration.trim().length >= 80
          ? proposed.narration.trim()
          : fallbackNarration(currentScene),
      suggestedActions:
        dedupeStrings(proposed.suggestedActions).slice(0, 4).length >= 2
          ? dedupeStrings(proposed.suggestedActions).slice(0, 4)
          : currentScene.suggestionPool.slice(0, 3),
      memoryCandidates: proposed.memoryCandidates,
      worldUpdates: normalizedUpdates,
      sceneTransition,
      endingTrigger: ending,
      currentSceneId,
      resultingSceneId: ending ? currentSceneId : sceneAfterTransition.id,
      runStatus,
    },
    worldState: {
      ...nextState,
      flags: nextFlags,
    },
  };
}
