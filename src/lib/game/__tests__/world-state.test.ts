import { describe, expect, it } from "vitest";

import { getScene } from "@/lib/domain/campaign";
import { createInitialWorldState } from "@/lib/domain/defaults";
import { applyWorldUpdates } from "@/lib/game/rules";

describe("applyWorldUpdates", () => {
  it("adds only allowed clues and clamps suspect trust", () => {
    const scene = getScene("atrium_of_static");
    const state = createInitialWorldState();

    const { nextState, normalizedUpdates } = applyWorldUpdates(scene, state, {
      cluesAdded: ["lullaby_sequence", "true_chorus_transcript"],
      inventoryAdded: ["bell_key"],
      flagsSet: ["heard_lullaby", "illegal_flag"],
      suspectNotes: {
        iris_vale: ["She flinched at the lullaby."],
      },
      suspectTrustDeltas: {
        iris_vale: 10,
      },
    });

    expect(normalizedUpdates.cluesAdded).toEqual(["lullaby_sequence"]);
    expect(normalizedUpdates.flagsSet).toEqual(["heard_lullaby"]);
    expect(nextState.inventory).toContain("bell_key");
    expect(nextState.npcStates.iris_vale.trust).toBe(5);
  });
});
