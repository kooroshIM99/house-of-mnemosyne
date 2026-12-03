import { notFound } from "next/navigation";

import { RunPlayground } from "@/components/run-playground";
import { requireUser } from "@/lib/auth";
import { getRepositoryForUser } from "@/lib/repository";

export default async function RunPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const user = await requireUser();

  const { runId } = await params;
  const repository = await getRepositoryForUser(user);
  const profile = await repository.ensureProfile(user);

  let snapshot;

  try {
    snapshot = await repository.getRunSnapshot(profile, user.id, runId);
  } catch {
    notFound();
  }

  return <RunPlayground initialSnapshot={snapshot} />;
}
