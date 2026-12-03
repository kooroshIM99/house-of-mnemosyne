import type {
  GameRun,
  MemoryCandidate,
  MemoryItem,
  PlayerProfile,
  RunSnapshot,
  RunSummary,
  ValidatedTurnOutcome,
  WorldState,
} from "@/lib/domain/types";
import type { AppUser } from "@/lib/auth";

export interface CommitTurnArgs {
  runId: string;
  turnIndex: number;
  playerInput: string;
  outcome: ValidatedTurnOutcome;
  worldState: WorldState;
  recapSummary: string;
  previousResponseId: string | null;
  memoryCandidates: MemoryCandidate[];
}

export interface GameDataRepository {
  ensureProfile(user: AppUser): Promise<PlayerProfile>;
  listRuns(userId: string): Promise<RunSummary[]>;
  createRun(userId: string): Promise<GameRun>;
  archiveRun(userId: string, runId: string): Promise<void>;
  getRunSnapshot(
    profile: PlayerProfile,
    userId: string,
    runId: string,
  ): Promise<RunSnapshot>;
  rankRelevantMemories(
    snapshot: RunSnapshot,
    query: string,
  ): Promise<MemoryItem[]>;
  commitTurn(args: CommitTurnArgs): Promise<void>;
}
