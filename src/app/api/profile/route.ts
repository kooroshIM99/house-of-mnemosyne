import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getRepositoryForUser } from "@/lib/repository";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const repository = await getRepositoryForUser(user);
  const profile = await repository.ensureProfile(user);
  const runs = await repository.listRuns(user.id);

  return NextResponse.json({ profile, runs });
}
