import { describe, expect, it } from "vitest";

import type { MemoryItem } from "@/lib/domain/types";
import { rankMemoriesLocally } from "@/lib/game/memory";

const now = new Date().toISOString();

const memories: MemoryItem[] = [
  {
    id: "1",
    runId: "run",
    summary: "You learned the witness's true name from the red archive ledger.",
    tags: ["witness", "archive", "name"],
    relatedSceneId: "red_archive",
    salience: 5,
    status: "active",
    createdAt: now,
  },
  {
    id: "2",
    runId: "run",
    summary: "The atrium smelled like metal and rain.",
    tags: ["atmosphere"],
    relatedSceneId: "atrium_of_static",
    salience: 1,
    status: "resolved",
    createdAt: now,
  },
];

describe("rankMemoriesLocally", () => {
  it("surfaces clue memories above stale flavor text", () => {
    const ranked = rankMemoriesLocally(
      memories,
      "Ask about the witness name",
      ["witness", "archive"],
      2,
    );

    expect(ranked[0]?.id).toBe("1");
  });
});
