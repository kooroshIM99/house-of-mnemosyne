import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getRepositoryForUser } from "@/lib/repository";

export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const repository = await getRepositoryForUser(user);
  await repository.ensureProfile(user);
  const run = await repository.createRun(user.id);

  return NextResponse.json({ runId: run.id });
}
