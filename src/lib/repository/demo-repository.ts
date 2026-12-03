import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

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

interface DemoDb {
  profiles: Record<string, PlayerProfile>;
  runs: GameRun[];
  turns: GameTurn[];
  memories: MemoryItem[];
  worldStates: Record<string, WorldState>;
}

const demoDbPath = path.join(
  "/Users/apple/Documents/Codex/2026-07-03/i-2",
  "work",
  "demo-db.json",
);

const emptyDb: DemoDb = {
  profiles: {},
  runs: [],
  turns: [],
  memories: [],
  worldStates: {},
};

let writeQueue = Promise.resolve();

async function ensureDbFile() {
  await mkdir(path.dirname(demoDbPath), { recursive: true });

  try {
    await readFile(demoDbPath, "utf8");
  } catch {
    await writeFile(demoDbPath, JSON.stringify(emptyDb, null, 2), "utf8");
  }
}

async function readDb() {
  await ensureDbFile();
  const raw = await readFile(demoDbPath, "utf8");
  return JSON.parse(raw) as DemoDb;
}

async function writeDb(db: DemoDb) {
  await writeFile(demoDbPath, JSON.stringify(db, null, 2), "utf8");
}

async function mutateDb<T>(mutator: (db: DemoDb) => Promise<T> | T) {
  const next = writeQueue.then(async () => {
    const db = await readDb();
    const result = await mutator(db);
    await writeDb(db);
    return result;
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );

  return next;
}

export class DemoRepository implements GameDataRepository {
  async ensureProfile(user: AppUser) {
    return mutateDb(async (db) => {
      if (!db.profiles[user.id]) {
        db.profiles[user.id] = {
          id: user.id,
          email: user.email || "demo@mnemosyne.local",
          displayName:
            (user.user_metadata?.full_name as string | undefined) || "Demo Investigator",
          alias:
            (user.user_metadata?.preferred_username as string | undefined) ||
            "Sleepless Witness",
          pronouns:
            (user.user_metadata?.pronouns as string | undefined) || "they/them",
          createdAt: new Date().toISOString(),
        };
      }

      return db.profiles[user.id];
    });
  }

  async listRuns(userId: string) {
    const db = await readDb();
    return db.runs
      .filter((run) => run.userId === userId)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map(
        (run) =>
          ({
            id: run.id,
            status: run.status,
            currentSceneId: run.currentSceneId,
            turnCount: run.turnCount,
            updatedAt: run.updatedAt,
            endingId: run.endingId,
          }) satisfies RunSummary,
      );
  }

  async createRun(userId: string) {
    return mutateDb(async (db) => {
      const now = new Date().toISOString();
      const run: GameRun = {
        id: randomUUID(),
        userId,
        campaignId: campaign.id,
        currentSceneId: campaign.startSceneId,
        status: "active",
        endingId: null,
        previousResponseId: null,
        turnCount: 0,
        recapSummary: createInitialRecapSummary(),
        createdAt: now,
        updatedAt: now,
      };

      db.runs.unshift(run);
      db.worldStates[run.id] = createInitialWorldState();
      return run;
    });
  }

  async archiveRun(userId: string, runId: string) {
    await mutateDb(async (db) => {
      const run = db.runs.find((candidate) => candidate.id === runId && candidate.userId === userId);

      if (!run) {
        throw new Error("Run not found.");
      }

      run.status = "archived";
      run.updatedAt = new Date().toISOString();
    });
  }

  async getRunSnapshot(profile: PlayerProfile, userId: string, runId: string) {
    const db = await readDb();
    const run = db.runs.find((candidate) => candidate.id === runId && candidate.userId === userId);

    if (!run) {
      throw new Error("Run not found.");
    }

    const worldState = db.worldStates[run.id] || createInitialWorldState();
    const recentTurns = db.turns
      .filter((turn) => turn.runId === run.id)
      .sort((left, right) => left.turnIndex - right.turnIndex)
      .slice(-6);
    const memoryTimeline = db.memories
      .filter((memory) => memory.runId === run.id)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, 12);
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
    return rankMemoriesLocally(
      snapshot.memoryTimeline,
      query,
      [snapshot.scene.id, ...snapshot.worldState.clues, ...snapshot.worldState.inventory],
      5,
    );
  }

  async commitTurn(args: CommitTurnArgs) {
    await mutateDb(async (db) => {
      const run = db.runs.find((candidate) => candidate.id === args.runId);

      if (!run) {
        throw new Error("Run not found.");
      }

      const createdAt = new Date().toISOString();

      db.turns.push({
        id: randomUUID(),
        runId: args.runId,
        turnIndex: args.turnIndex,
        playerInput: args.playerInput,
        narration: args.outcome.narration,
        structuredOutcome: args.outcome,
        createdAt,
      });

      run.currentSceneId = args.outcome.resultingSceneId;
      run.status = args.outcome.runStatus;
      run.endingId = args.outcome.endingTrigger;
      run.turnCount = args.turnIndex;
      run.previousResponseId = args.previousResponseId;
      run.recapSummary = args.recapSummary;
      run.updatedAt = createdAt;
      db.worldStates[args.runId] = args.worldState;

      for (const candidate of args.memoryCandidates) {
        db.memories.push({
          id: randomUUID(),
          runId: args.runId,
          summary: candidate.summary,
          tags: candidate.tags,
          relatedSceneId: candidate.relatedSceneId || null,
          salience: candidate.salience,
          status: "active",
          createdAt,
        });
      }
    });
  }
}
