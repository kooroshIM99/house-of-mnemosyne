"use client";

import {
  Activity,
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Bookmark,
  Drama,
  SearchCheck,
  SendHorizonal,
  Sparkles,
} from "lucide-react";

import { campaign, getEnding, getScene } from "@/lib/domain/campaign";
import type { MemoryItem, RunSnapshot } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

type StreamCompletePayload = RunSnapshot & {
  latestNarration: string;
};

function parseSseChunk(chunk: string) {
  const blocks = chunk.split("\n\n").filter(Boolean);

  return blocks
    .map((block) => {
      const lines = block.split("\n");
      const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
      const data = lines
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");
      return event && data ? { event, data } : null;
    })
    .filter(Boolean) as Array<{ event: string; data: string }>;
}

function titleForMemory(memory: MemoryItem) {
  if (memory.relatedSceneId) {
    return getScene(memory.relatedSceneId)?.title || memory.relatedSceneId;
  }

  return "Case memory";
}

export function RunPlayground({ initialSnapshot }: { initialSnapshot: RunSnapshot }) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [draft, setDraft] = useState("");
  const [streamedNarration, setStreamedNarration] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activePanel, setActivePanel] = useState<"clues" | "suspects" | "memories">(
    "clues",
  );
  const transcriptRef = useRef<HTMLDivElement>(null);
  const deferredNarration = useDeferredValue(streamedNarration);

  const currentEnding = snapshot.run.endingId ? getEnding(snapshot.run.endingId) : null;

  const autoscroll = useEffectEvent(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: "smooth",
    });
  });

  useEffect(() => {
    autoscroll();
  }, [snapshot.recentTurns, deferredNarration]);

  const visibleTranscript = useMemo(() => {
    if (!streamedNarration) {
      return snapshot.recentTurns;
    }

    return [
      ...snapshot.recentTurns,
      {
        id: "streaming",
        runId: snapshot.run.id,
        turnIndex: snapshot.run.turnCount + 1,
        playerInput: draft,
        narration: streamedNarration,
        structuredOutcome: {
          ...snapshot.recentTurns.at(-1)?.structuredOutcome,
          currentSceneId: snapshot.run.currentSceneId,
          resultingSceneId: snapshot.run.currentSceneId,
          runStatus: snapshot.run.status,
          worldUpdates: {
            cluesAdded: [],
            inventoryAdded: [],
            flagsSet: [],
            suspectNotes: {},
            suspectTrustDeltas: {},
          },
          suggestedActions: [],
          memoryCandidates: [],
          sceneTransition: null,
          endingTrigger: null,
        },
        createdAt: new Date().toISOString(),
      },
    ];
  }, [draft, snapshot.recentTurns, snapshot.run.currentSceneId, snapshot.run.id, snapshot.run.status, snapshot.run.turnCount, streamedNarration]);

  async function submitTurn(input: string) {
    setError(null);
    setSubmitting(true);
    setStreamedNarration("");

    try {
      const response = await fetch(`/api/runs/${snapshot.run.id}/turns`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ input }),
      });

      if (!response.ok || !response.body) {
        const payload = await response.json();
        throw new Error(payload.error || "Unable to resolve the turn.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const parsed = parseSseChunk(buffer);
        const consumedLength = parsed.reduce(
          (total, item) => total + `event: ${item.event}\ndata: ${item.data}\n\n`.length,
          0,
        );

        if (parsed.length) {
          buffer = buffer.slice(consumedLength);
        }

        for (const item of parsed) {
          if (item.event === "delta") {
            setStreamedNarration((current) => current + item.data);
          }

          if (item.event === "complete") {
            const payload = JSON.parse(item.data) as StreamCompletePayload;
            startTransition(() => {
              setSnapshot(payload);
              setDraft("");
              setStreamedNarration("");
            });
            router.refresh();
          }
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to resolve turn.");
      setStreamedNarration("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-6 sm:px-8 lg:px-10">
      <section className="paper-panel-strong rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="section-label">
              Chapter {snapshot.scene.chapter} · {snapshot.scene.title}
            </div>
            <h1 className="display-type mt-2 text-4xl text-[var(--foreground)]">
              {campaign.title}
            </h1>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-[var(--muted)]">
              {snapshot.scene.objective}
            </p>
          </div>

          <div className="rounded-[24px] border border-[var(--line)] bg-black/10 px-4 py-3 text-right text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
            Turn {snapshot.run.turnCount}
            <div className="mt-1 text-[0.65rem]">
              {snapshot.run.status === "completed" ? "ending sealed" : "memory stable"}
            </div>
          </div>
        </div>
      </section>

      {currentEnding ? (
        <section className="mt-5 rounded-[24px] border border-[var(--accent)]/35 bg-[var(--accent)]/8 p-5 text-sm leading-7 text-[var(--foreground)]">
          <div className="section-label">Ending</div>
          <h2 className="display-type mt-2 text-3xl">{currentEnding.label}</h2>
          <p className="mt-2 max-w-4xl text-[var(--muted)]">{currentEnding.epilogue}</p>
        </section>
      ) : null}

      {error ? (
        <section className="mt-5 rounded-[22px] border border-[var(--danger)]/35 bg-[var(--danger)]/10 p-4 text-sm text-[#f0c7c2]">
          {error}
        </section>
      ) : null}

      <section className="dossier-grid mt-6">
        <div className="paper-panel grain flex min-h-[70vh] flex-col rounded-[28px] p-5 sm:p-6">
          <div className="section-label">Narrative Log</div>
          <div
            ref={transcriptRef}
            className="soft-scroll mt-5 flex-1 space-y-4 overflow-y-auto pr-1"
          >
            <article className="rounded-[24px] border border-[var(--line)] bg-black/10 p-5">
              <p className="section-label">Opening Beat</p>
              <p className="mt-3 text-sm leading-7 text-[var(--foreground)]">
                {snapshot.scene.openingBeat}
              </p>
            </article>

            {visibleTranscript.map((turn, index) => (
              <article
                key={turn.id}
                className={cn(
                  "rounded-[24px] border p-5",
                  turn.id === "streaming"
                    ? "pulse-border border-[var(--accent)]/30 bg-[var(--accent)]/8"
                    : "border-[var(--line)] bg-black/10",
                )}
              >
                <p className="section-label">
                  {turn.id === "streaming" ? "Streaming response" : `Turn ${index + 1}`}
                </p>
                <p className="mt-3 rounded-2xl border border-[var(--line)] bg-black/10 px-4 py-3 text-sm text-[var(--muted)]">
                  {turn.playerInput}
                </p>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[var(--foreground)]">
                  {turn.narration}
                </p>
              </article>
            ))}
          </div>

          {snapshot.run.status !== "completed" ? (
            <div className="mt-5 rounded-[24px] border border-[var(--line)] bg-black/10 p-4">
              <div className="flex flex-wrap gap-2">
                {snapshot.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setDraft(suggestion)}
                    className="rounded-full border border-[var(--line)] px-3 py-2 text-xs text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--foreground)]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Type any action, question, accusation, or impossible theory."
                className="mt-4 min-h-32 w-full rounded-[22px] border border-[var(--line)] bg-[#110c09]/70 px-4 py-4 text-sm leading-7 text-[var(--foreground)] outline-none transition focus:border-[var(--accent)]"
              />

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                  Save state persists after every completed turn
                </p>
                <button
                  type="button"
                  disabled={submitting || !draft.trim()}
                  onClick={() => submitTurn(draft)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#29180d] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <SendHorizonal size={16} />
                  {submitting ? "Consulting the house..." : "Commit turn"}
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-2 lg:hidden">
            {[
              ["clues", "Clues"],
              ["suspects", "Suspects"],
              ["memories", "Memories"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() =>
                  setActivePanel(value as "clues" | "suspects" | "memories")
                }
                className={cn(
                  "rounded-full border px-3 py-2 text-xs uppercase tracking-[0.15em]",
                  activePanel === value
                    ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--foreground)]"
                    : "border-[var(--line)] text-[var(--muted)]",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <Activity mode={activePanel === "clues" ? "visible" : "hidden"}>
            <aside className={cn("paper-panel rounded-[28px] p-5 sm:p-6", activePanel !== "clues" ? "hidden lg:block" : "")}>
              <div className="section-label flex items-center gap-2">
                <SearchCheck size={14} />
                Clue Board
              </div>
              <div className="mt-4 space-y-3">
                {snapshot.worldState.clues.length ? (
                  snapshot.worldState.clues.map((clueId) => (
                    <article
                      key={clueId}
                      className="rounded-[20px] border border-[var(--line)] bg-black/10 p-4"
                    >
                      <h3 className="text-sm font-semibold text-[var(--foreground)]">
                        {campaign.clues[clueId]?.label || clueId}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                        {campaign.clues[clueId]?.description}
                      </p>
                    </article>
                  ))
                ) : (
                  <p className="rounded-[20px] border border-dashed border-[var(--line)] p-4 text-sm text-[var(--muted)]">
                    No hard clues yet. The house is still teasing the shape of the case.
                  </p>
                )}
              </div>

              <div className="section-label mt-6 flex items-center gap-2">
                <Archive size={14} />
                Inventory
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {snapshot.worldState.inventory.length ? (
                  snapshot.worldState.inventory.map((itemId) => (
                    <span
                      key={itemId}
                      className="rounded-full border border-[var(--line)] px-3 py-2 text-xs text-[var(--foreground)]"
                    >
                      {campaign.inventory[itemId]?.label || itemId}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-[var(--muted)]">Nothing pocketed yet.</span>
                )}
              </div>
            </aside>
          </Activity>

          <Activity mode={activePanel === "suspects" ? "visible" : "hidden"}>
            <aside className={cn("paper-panel rounded-[28px] p-5 sm:p-6", activePanel !== "suspects" ? "hidden lg:block" : "")}>
              <div className="section-label flex items-center gap-2">
                <Drama size={14} />
                Suspect Ledger
              </div>
              <div className="mt-4 space-y-3">
                {Object.values(snapshot.worldState.npcStates).map((suspect) => (
                  <article
                    key={suspect.key}
                    className="rounded-[20px] border border-[var(--line)] bg-black/10 p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--foreground)]">
                          {suspect.label}
                        </h3>
                        <p className="mt-1 text-xs uppercase tracking-[0.15em] text-[var(--muted)]">
                          {suspect.status}
                        </p>
                      </div>
                      <span className="rounded-full border border-[var(--line)] px-3 py-1 text-xs text-[var(--foreground)]">
                        Trust {suspect.trust}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-2 text-sm leading-6 text-[var(--muted)]">
                      {suspect.notes.slice(-3).map((note) => (
                        <li key={note}>• {note}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </aside>
          </Activity>

          <Activity mode={activePanel === "memories" ? "visible" : "hidden"}>
            <aside className={cn("paper-panel rounded-[28px] p-5 sm:p-6", activePanel !== "memories" ? "hidden lg:block" : "")}>
              <div className="section-label flex items-center gap-2">
                <Bookmark size={14} />
                Memory Timeline
              </div>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                Recap: {snapshot.run.recapSummary}
              </p>

              <div className="mt-4 space-y-3">
                {snapshot.memoryTimeline.length ? (
                  snapshot.memoryTimeline.map((memory) => (
                    <article
                      key={memory.id}
                      className="rounded-[20px] border border-[var(--line)] bg-black/10 p-4"
                    >
                      <p className="section-label">{titleForMemory(memory)}</p>
                      <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">
                        {memory.summary}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {memory.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="rounded-[20px] border border-dashed border-[var(--line)] p-4 text-sm text-[var(--muted)]">
                    The dossier will start compressing memory after a few turns.
                  </div>
                )}
              </div>
            </aside>
          </Activity>

          <aside className="paper-panel rounded-[28px] p-5 sm:p-6">
            <div className="section-label flex items-center gap-2">
              <Sparkles size={14} />
              Stability Report
            </div>
            <div className="mt-4 space-y-3 text-sm leading-7 text-[var(--muted)]">
              <p>Current scene: {snapshot.scene.title}</p>
              <p>Persisted clues: {snapshot.worldState.clues.length}</p>
              <p>Memory packets: {snapshot.memoryTimeline.length}</p>
              <p>Last saved: {new Date(snapshot.run.updatedAt).toLocaleString()}</p>
              <p className="rounded-[20px] border border-[var(--line)] bg-black/10 p-3">
                {snapshot.run.status === "completed"
                  ? "This dossier is complete. You can review it or archive it from the dashboard."
                  : "Every validated turn is written to the dossier before the UI refreshes."}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
