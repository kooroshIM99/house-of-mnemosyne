export type RunStatus = "active" | "completed" | "archived";
export type MemoryStatus = "active" | "resolved" | "hidden";
export type EndingId =
  | "break-the-bell"
  | "join-the-archive"
  | "feed-the-moth";

export interface RegistryItem {
  label: string;
  description: string;
}

export interface SuspectBlueprint {
  label: string;
  initialTrust: number;
  initialStatus: string;
  initialNotes: string[];
}

export interface SuspectState {
  key: string;
  label: string;
  trust: number;
  status: string;
  notes: string[];
}

export interface WorldState {
  clues: string[];
  inventory: string[];
  npcStates: Record<string, SuspectState>;
  flags: Record<string, boolean>;
}

export interface MemoryCandidate {
  summary: string;
  tags: string[];
  salience: number;
  relatedSceneId?: string | null;
}

export interface TurnWorldUpdates {
  cluesAdded: string[];
  inventoryAdded: string[];
  flagsSet: string[];
  suspectNotes: Record<string, string[]>;
  suspectTrustDeltas: Record<string, number>;
}

export interface ProposedTurnPayload {
  narration: string;
  suggestedActions: string[];
  memoryCandidates: MemoryCandidate[];
  worldUpdates: TurnWorldUpdates;
  sceneTransition: string | null;
  endingTrigger: EndingId | null;
}

export interface ValidatedTurnOutcome extends ProposedTurnPayload {
  currentSceneId: string;
  resultingSceneId: string;
  runStatus: RunStatus;
}

export interface GameRun {
  id: string;
  userId: string;
  campaignId: string;
  currentSceneId: string;
  status: RunStatus;
  endingId: EndingId | null;
  previousResponseId: string | null;
  turnCount: number;
  recapSummary: string;
  createdAt: string;
  updatedAt: string;
}

export interface GameTurn {
  id: string;
  runId: string;
  turnIndex: number;
  playerInput: string;
  narration: string;
  structuredOutcome: ValidatedTurnOutcome;
  createdAt: string;
}

export interface MemoryItem {
  id: string;
  runId: string;
  summary: string;
  tags: string[];
  relatedSceneId: string | null;
  salience: number;
  status: MemoryStatus;
  createdAt: string;
}

export interface PlayerProfile {
  id: string;
  email: string;
  displayName: string;
  alias: string;
  pronouns: string;
  createdAt: string;
}

export interface SceneEnding {
  id: EndingId;
  label: string;
  requires: string[];
}

export interface SceneDefinition {
  id: string;
  chapter: number;
  title: string;
  objective: string;
  openingBeat: string;
  atmosphere: string;
  npcs: string[];
  allowedTransitions: string[];
  transitionRequirements: Record<string, string[]>;
  discoverableClues: string[];
  discoverableInventory: string[];
  mutableFlags: string[];
  suggestionPool: string[];
  hintPool: string[];
  endings?: SceneEnding[];
}

export interface CampaignDefinition {
  id: string;
  title: string;
  premise: string;
  startSceneId: string;
  clues: Record<string, RegistryItem>;
  inventory: Record<string, RegistryItem>;
  suspects: Record<string, SuspectBlueprint>;
  scenes: Record<string, SceneDefinition>;
  endings: Record<EndingId, { label: string; epilogue: string }>;
}

export interface RunSummary {
  id: string;
  status: RunStatus;
  currentSceneId: string;
  turnCount: number;
  updatedAt: string;
  endingId: EndingId | null;
}

export interface RunSnapshot {
  profile: PlayerProfile;
  run: GameRun;
  worldState: WorldState;
  recentTurns: GameTurn[];
  memoryTimeline: MemoryItem[];
  retrievedMemories: MemoryItem[];
  scene: SceneDefinition;
  suggestions: string[];
}
