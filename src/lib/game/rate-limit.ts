const recentTurnsByUser = new Map<string, number[]>();

const WINDOW_MS = 60_000;
const MAX_TURNS_PER_WINDOW = 6;

export function consumeTurnRateLimit(userId: string) {
  const now = Date.now();
  const recent = recentTurnsByUser.get(userId) || [];
  const filtered = recent.filter((timestamp) => now - timestamp < WINDOW_MS);

  if (filtered.length >= MAX_TURNS_PER_WINDOW) {
    return false;
  }

  filtered.push(now);
  recentTurnsByUser.set(userId, filtered);
  return true;
}
