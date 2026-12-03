import { campaign, getScene } from "@/lib/domain/campaign";
import type {
  EndingId,
  MemoryCandidate,
  ProposedTurnPayload,
  RunSnapshot,
} from "@/lib/domain/types";
import { dedupeStrings } from "@/lib/utils";

const exploreWords = ["look", "inspect", "search", "listen", "trace", "study", "read", "ask", "question", "touch", "examine"];
const takeWords = ["take", "pocket", "grab", "harvest", "lift", "keep"];
const moveWords = ["go", "enter", "head", "move", "follow", "return", "descend", "climb"];

function mentionsAny(input: string, words: string[]) {
  return words.some((word) => input.includes(word));
}

function sceneAlias(sceneId: string) {
  return sceneId.replaceAll("_", " ");
}

function deriveTransition(snapshot: RunSnapshot, input: string) {
  const currentScene = snapshot.scene;

  for (const sceneId of currentScene.allowedTransitions) {
    const scene = getScene(sceneId);
    const alias = sceneAlias(sceneId);

    if (
      input.includes(alias) ||
      input.includes(scene.title.toLowerCase()) ||
      scene.title
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word.length > 4 && input.includes(word))
    ) {
      return sceneId;
    }
  }

  if (mentionsAny(input, moveWords)) {
    return currentScene.allowedTransitions[0] || null;
  }

  return null;
}

function deriveEnding(snapshot: RunSnapshot, input: string): EndingId | null {
  if (snapshot.scene.id !== "eclipse_atrium") {
    return null;
  }

  if (input.includes("break") || input.includes("shatter") || input.includes("bell")) {
    return "break-the-bell";
  }

  if (input.includes("archive") || input.includes("join") || input.includes("keeper")) {
    return "join-the-archive";
  }

  if (input.includes("moth") || input.includes("feed") || input.includes("consume")) {
    return "feed-the-moth";
  }

  return null;
}

export function generateFallbackTurn(
  snapshot: RunSnapshot,
  playerInput: string,
): ProposedTurnPayload {
  const input = playerInput.toLowerCase();
  const currentScene = snapshot.scene;
  const missingClues = currentScene.discoverableClues.filter(
    (clueId) => !snapshot.worldState.clues.includes(clueId),
  );
  const missingInventory = currentScene.discoverableInventory.filter(
    (itemId) => !snapshot.worldState.inventory.includes(itemId),
  );
  const unsetFlags = currentScene.mutableFlags.filter(
    (flag) => !snapshot.worldState.flags[flag],
  );

  const cluesAdded =
    missingClues.length && mentionsAny(input, exploreWords)
      ? [missingClues[0]]
      : [];
  const inventoryAdded =
    missingInventory.length && mentionsAny(input, takeWords)
      ? [missingInventory[0]]
      : [];

  const flagsSet = dedupeStrings([
    ...unsetFlags
      .filter((flag) => !flag.startsWith("took_"))
      .slice(0, mentionsAny(input, exploreWords) ? 2 : 1),
    ...unsetFlags.filter((flag) => flag.startsWith("took_")).slice(
      0,
      inventoryAdded.length,
    ),
  ]).slice(0, 4);

  const suspectKey =
    currentScene.npcs.find((npc) =>
      input.includes(campaign.suspects[npc]?.label.toLowerCase().split(" ")[0] || ""),
    ) || currentScene.npcs[0];

  const transition = deriveTransition(snapshot, input);
  const endingTrigger = deriveEnding(snapshot, input);

  const discoveredCopy = cluesAdded
    .map((clueId) => campaign.clues[clueId]?.label || clueId)
    .concat(inventoryAdded.map((itemId) => campaign.inventory[itemId]?.label || itemId));

  const memoryCandidates: MemoryCandidate[] = [
    {
      summary: discoveredCopy.length
        ? `You pushed the ${currentScene.title} scene forward by securing ${discoveredCopy.join(" and ")}.`
        : `You tested the mood of ${currentScene.title} and learned how the room responds to pressure.`,
      tags: dedupeStrings([
        currentScene.id,
        ...cluesAdded,
        ...inventoryAdded,
        suspectKey || "case",
      ]).slice(0, 4),
      salience: discoveredCopy.length ? 4 : 2,
      relatedSceneId: currentScene.id,
    },
  ];

  const narration = [
    `${currentScene.openingBeat} ${currentScene.atmosphere}`,
    discoveredCopy.length
      ? `Your move changes the balance of the room: ${discoveredCopy.join(", ")} now belongs to the dossier instead of the house.`
      : `The house does not yield a clean artifact yet, but it does reveal a pressure point you can exploit on the next move.`,
    transition
      ? `A path begins to open toward ${getScene(transition).title}.`
      : `The scene stays unstable, inviting a sharper question or a more reckless touch.`,
  ].join(" ");

  return {
    narration,
    suggestedActions: currentScene.suggestionPool.slice(0, 3),
    memoryCandidates,
    worldUpdates: {
      cluesAdded,
      inventoryAdded,
      flagsSet,
      suspectNotes: suspectKey
        ? {
            [suspectKey]: [
              discoveredCopy.length
                ? `Reacted when you forced the scene to reveal ${discoveredCopy[0]}.`
                : "Watched your move without fully committing.",
            ],
          }
        : {},
      suspectTrustDeltas: suspectKey
        ? {
            [suspectKey]: input.includes("accuse") ? -1 : 1,
          }
        : {},
    },
    sceneTransition: transition,
    endingTrigger,
  };
}

export function generateFallbackSummary(snapshot: RunSnapshot, narration: string) {
  const latestClues = snapshot.worldState.clues
    .slice(-2)
    .map((clueId) => campaign.clues[clueId]?.label || clueId);

  return {
    recapSummary: [
      snapshot.run.recapSummary,
      `Most recently, the player pressed through ${snapshot.scene.title}.`,
      latestClues.length
        ? `Confirmed leads now include ${latestClues.join(" and ")}.`
        : "No durable clue was secured, but the atmosphere and suspect reactions narrowed the next move.",
      `Latest turn: ${narration}`,
    ]
      .join(" ")
      .slice(-680),
    memoryCandidates: [
      {
        summary: `At ${snapshot.scene.title}, the latest turn reinforced the case direction.`,
        tags: [snapshot.scene.id, "fallback", "recap"],
        salience: 3,
        relatedSceneId: snapshot.scene.id,
      },
    ],
  };
}
