"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Archive, Hourglass, DoorOpen } from "lucide-react";

import type { PlayerProfile, RunSummary } from "@/lib/domain/types";
import { campaign, getEnding, getScene } from "@/lib/domain/campaign";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function DashboardShell({
  profile,
  runs,
  authMode,
}: {
  profile: PlayerProfile;
  runs: RunSummary[];
  authMode: "demo" | "supabase";
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [archivingRunId, setArchivingRunId] = useState<string | null>(null);

  function createRun() {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/runs", { method: "POST" });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.error || "Unable to create run.");
        }

        router.push(`/runs/${payload.runId}`);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Unable to create run.");
      }
    });
  }

  async function archiveRun(runId: string) {
    setError(null);
    setArchivingRunId(runId);

    try {
      const response = await fetch(`/api/runs/${runId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      });

      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error || "Unable to archive run.");
      }

      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to archive run.");
    } finally {
      setArchivingRunId(null);
    }
  }

  async function signOut() {
    if (authMode === "supabase") {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    } else {
      await fetch("/api/demo/session", { method: "DELETE" });
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-8 sm:px-8 lg:px-10">
      <section className="paper-panel-strong grain rounded-[30px] p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="section-label">Casekeeping Desk</div>
            <h1 className="display-type mt-3 text-5xl text-[var(--foreground)]">
              Welcome back, {profile.alias}
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--muted)]">
              One house. One vanished witness. Three ways to decide what truth
              should cost. Resume your dossier or open a fresh run of{" "}
              {campaign.title}.
            </p>
            {authMode === "demo" ? (
              <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
                Demo mode · local saves stored on this machine
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={createRun}
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#27170f] transition hover:brightness-105 disabled:opacity-45"
            >
              <Plus size={16} />
              {isPending ? "Opening..." : "Start new run"}
            </button>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition hover:border-[var(--accent)]"
            >
              <DoorOpen size={16} />
              Sign out
            </button>
          </div>
        </div>

        {error ? (
          <p className="mt-5 rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[#f1c3bc]">
            {error}
          </p>
        ) : null}
      </section>

      <section className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_340px]">
        <div className="paper-panel rounded-[28px] p-5 sm:p-6">
          <div className="section-label">Saved Runs</div>
          <div className="mt-5 grid gap-4">
            {runs.length ? (
              runs.map((run) => {
                const scene = getScene(run.currentSceneId);
                const ending = run.endingId ? getEnding(run.endingId) : null;

                return (
                  <article
                    key={run.id}
                    className="rounded-[24px] border border-[var(--line)] bg-black/10 p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="section-label">
                          {run.status === "completed" ? "Closed Dossier" : "Open Dossier"}
                        </p>
                        <h2 className="display-type mt-2 text-3xl text-[var(--foreground)]">
                          {scene.title}
                        </h2>
                        <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
                          {ending
                            ? ending.epilogue
                            : `${scene.objective} ${scene.atmosphere}`}
                        </p>
                        <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                          {run.turnCount} turns · updated{" "}
                          {new Date(run.updatedAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:min-w-[170px]">
                        <button
                          type="button"
                          onClick={() => router.push(`/runs/${run.id}`)}
                          className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[#27170f]"
                        >
                          {run.status === "completed" ? "Review ending" : "Resume run"}
                        </button>
                        {run.status === "completed" ? (
                          <button
                            type="button"
                            onClick={() => archiveRun(run.id)}
                            disabled={archivingRunId === run.id}
                            className="rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--foreground)]"
                          >
                            {archivingRunId === run.id ? "Archiving..." : "Archive"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="rounded-[24px] border border-dashed border-[var(--line)] bg-black/10 p-6 text-sm leading-7 text-[var(--muted)]">
                No saved runs yet. Open a dossier and the house will start
                remembering you.
              </div>
            )}
          </div>
        </div>

        <aside className="paper-panel rounded-[28px] p-5 sm:p-6">
          <div className="section-label">Run Conditions</div>
          <div className="mt-5 space-y-4 text-sm leading-7 text-[var(--muted)]">
            <p className="flex gap-3">
              <Hourglass className="mt-1 shrink-0 text-[var(--accent)]" size={16} />
              Long runs compact themselves every 20 turns so memory stays coherent.
            </p>
            <p className="flex gap-3">
              <Archive className="mt-1 shrink-0 text-[var(--accent)]" size={16} />
              Every five turns, the dossier stores a compact episodic memory to
              recall later clues.
            </p>
          </div>
        </aside>
      </section>
    </main>
  );
}
