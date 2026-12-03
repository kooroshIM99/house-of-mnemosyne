import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { buildRunCompletionCopy, resolveTurn } from "@/lib/game/engine";
import { guardPlayerInput } from "@/lib/game/moderation";
import { consumeTurnRateLimit } from "@/lib/game/rate-limit";
import { getRepositoryForUser } from "@/lib/repository";
import { chunkText } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!consumeTurnRateLimit(user.id)) {
    return NextResponse.json(
      { error: "Too many turns too quickly. Wait a minute and try again." },
      { status: 429 },
    );
  }

  const { input } = (await request.json()) as { input?: string };

  try {
    const sanitizedInput = guardPlayerInput(input || "");
    const repository = await getRepositoryForUser(user);
    const profile = await repository.ensureProfile(user);
    const { runId } = await context.params;
    const snapshot = await repository.getRunSnapshot(profile, user.id, runId);
    const retrievedMemories = await repository.rankRelevantMemories(
      snapshot,
      sanitizedInput,
    );
    const enrichedSnapshot = { ...snapshot, retrievedMemories };
    const resolved = await resolveTurn(enrichedSnapshot, sanitizedInput);

    await repository.commitTurn({
      runId: snapshot.run.id,
      turnIndex: snapshot.run.turnCount + 1,
      playerInput: sanitizedInput,
      outcome: resolved.outcome,
      worldState: resolved.worldState,
      recapSummary: resolved.recapSummary,
      previousResponseId: resolved.previousResponseId,
      memoryCandidates: resolved.memoryCandidates,
    });

    const nextSnapshot = await repository.getRunSnapshot(profile, user.id, runId);
    const completion = buildRunCompletionCopy(resolved.outcome);
    const finalSnapshot = {
      ...nextSnapshot,
      run: {
        ...nextSnapshot.run,
        endingId: resolved.outcome.endingTrigger,
      },
      suggestions:
        resolved.outcome.runStatus === "completed"
          ? completion
            ? [completion.label]
            : []
          : resolved.outcome.suggestedActions,
      latestNarration: resolved.outcome.narration,
    };

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        for (const chunk of chunkText(resolved.outcome.narration, 90)) {
          controller.enqueue(
            encoder.encode(`event: delta\ndata: ${chunk.replace(/\n/g, " ")}\n\n`),
          );
        }

        controller.enqueue(
          encoder.encode(
            `event: complete\ndata: ${JSON.stringify(finalSnapshot)}\n\n`,
          ),
        );
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Turn failed." },
      { status: 400 },
    );
  }
}
