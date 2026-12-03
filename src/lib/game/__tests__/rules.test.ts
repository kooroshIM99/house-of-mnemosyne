import { describe, expect, it } from "vitest";

import { createInitialWorldState } from "@/lib/domain/defaults";
import { validateTurnPayload } from "@/lib/game/rules";

describe("validateTurnPayload", () => {
  it("rejects invalid scene jumps", () => {
    const state = createInitialWorldState();
    state.flags.heard_lullaby = true;

    const { outcome } = validateTurnPayload("atrium_of_static", state, {
      narration:
        "You try to step straight into the eclipse atrium, but the house refuses to collapse that much distance at once. The bells keep you anchored where you stand while the walls pretend not to notice your impatience.",
      suggestedActions: ["Follow the hum", "Question Iris"],
      memoryCandidates: [],
      worldUpdates: {
        cluesAdded: [],
        inventoryAdded: [],
        flagsSet: [],
        suspectNotes: {},
        suspectTrustDeltas: {},
      },
      sceneTransition: "eclipse_atrium",
      endingTrigger: null,
    });

    expect(outcome.sceneTransition).toBeNull();
    expect(outcome.resultingSceneId).toBe("atrium_of_static");
  });

  it("allows a transition after required flags are set", () => {
    const state = createInitialWorldState();

    const { outcome } = validateTurnPayload("atrium_of_static", state, {
      narration:
        "You memorize the bells, trace the lullaby into the stone, and the archive door finally exhales. The red corridor unlocks because you earned the sequence instead of guessing it, and the house yields a narrow path forward.",
      suggestedActions: ["Enter the red archive", "Ask Iris what changed"],
      memoryCandidates: [],
      worldUpdates: {
        cluesAdded: ["lullaby_sequence"],
        inventoryAdded: [],
        flagsSet: ["heard_lullaby"],
        suspectNotes: {},
        suspectTrustDeltas: {},
      },
      sceneTransition: "red_archive",
      endingTrigger: null,
    });

    expect(outcome.sceneTransition).toBe("red_archive");
    expect(outcome.resultingSceneId).toBe("red_archive");
  });
});
