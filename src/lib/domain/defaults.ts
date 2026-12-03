import { campaign, getScene } from "@/lib/domain/campaign";
import type { WorldState } from "@/lib/domain/types";

export function createInitialWorldState(): WorldState {
  return {
    clues: [],
    inventory: [],
    npcStates: Object.fromEntries(
      Object.entries(campaign.suspects).map(([key, suspect]) => [
        key,
        {
          key,
          label: suspect.label,
          trust: suspect.initialTrust,
          status: suspect.initialStatus,
          notes: [...suspect.initialNotes],
        },
      ]),
    ),
    flags: {
      entered_house: true,
      [`visited:${campaign.startSceneId}`]: true,
    },
  };
}

export function createInitialRecapSummary() {
  const startScene = getScene(campaign.startSceneId);

  return [
    "The player has just entered the House of Mnemosyne.",
    `Current scene: ${startScene.title}.`,
    "No major clues have been secured yet, but the house already recognizes them.",
  ].join(" ");
}
