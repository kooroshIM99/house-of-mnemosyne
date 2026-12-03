import type { MemoryCandidate, MemoryItem } from "@/lib/domain/types";
import { dedupeStrings } from "@/lib/utils";

function tokenize(value: string) {
  return dedupeStrings(
    value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((token) => token.length > 2),
  );
}

export function scoreMemory(
  memory: Pick<MemoryItem, "summary" | "tags" | "salience" | "status" | "createdAt">,
  query: string,
  contextualTags: string[] = [],
) {
  const queryTerms = tokenize(query);
  const summaryTerms = tokenize(memory.summary);
  const tagSet = new Set(memory.tags.map((tag) => tag.toLowerCase()));
  const contextualSet = new Set(contextualTags.map((tag) => tag.toLowerCase()));

  const overlap = queryTerms.filter((term) => summaryTerms.includes(term)).length;
  const tagOverlap = [...contextualSet].filter((tag) => tagSet.has(tag)).length;
  const recencyHours = Math.max(
    0,
    (Date.now() - new Date(memory.createdAt).getTime()) / 3_600_000,
  );
  const recencyBoost = Math.max(0, 8 - recencyHours / 6);
  const statusPenalty = memory.status === "active" ? 0 : 3;

  return memory.salience * 4 + overlap * 6 + tagOverlap * 5 + recencyBoost - statusPenalty;
}

export function rankMemoriesLocally(
  memories: MemoryItem[],
  query: string,
  contextualTags: string[],
  limit = 5,
) {
  return [...memories]
    .sort(
      (left, right) =>
        scoreMemory(right, query, contextualTags) -
        scoreMemory(left, query, contextualTags),
    )
    .slice(0, limit);
}

export function sanitizeMemoryCandidates(
  candidates: MemoryCandidate[],
  fallbackSceneId: string,
) {
  const seen = new Set<string>();

  return candidates
    .filter((candidate) => candidate.summary.trim().length >= 20)
    .map((candidate) => ({
      ...candidate,
      summary: candidate.summary.trim(),
      tags: dedupeStrings(candidate.tags).slice(0, 5),
      relatedSceneId: candidate.relatedSceneId || fallbackSceneId,
    }))
    .filter((candidate) => {
      const key = `${candidate.summary.toLowerCase()}::${candidate.tags.join(",")}`;

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .slice(0, 5);
}
