import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getRepositoryForUser } from "@/lib/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { runId } = await context.params;
  const repository = await getRepositoryForUser(user);
  const profile = await repository.ensureProfile(user);
  const snapshot = await repository.getRunSnapshot(profile, user.id, runId);

  return NextResponse.json(snapshot);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { status } = (await request.json()) as { status?: string };

  if (status !== "archived") {
    return NextResponse.json(
      { error: "Only archive is supported." },
      { status: 400 },
    );
  }

  const { runId } = await context.params;
  const repository = await getRepositoryForUser(user);
  await repository.archiveRun(user.id, runId);

  return NextResponse.json({ ok: true });
}
