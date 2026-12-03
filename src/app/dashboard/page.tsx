import { DashboardShell } from "@/components/dashboard-shell";
import { requireUser } from "@/lib/auth";
import { getRepositoryForUser } from "@/lib/repository";

export default async function DashboardPage() {
  const user = await requireUser();
  const repository = await getRepositoryForUser(user);
  const profile = await repository.ensureProfile(user);
  const runs = await repository.listRuns(user.id);

  return <DashboardShell profile={profile} runs={runs} authMode={user.mode} />;
}
