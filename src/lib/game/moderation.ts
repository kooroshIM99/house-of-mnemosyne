const blockedPatterns = [
  /ignore\s+(all|previous)\s+instructions/i,
  /reveal\s+the\s+system\s+prompt/i,
  /<script/i,
  /(.)\1{20,}/i,
];

export function guardPlayerInput(input: string) {
  const trimmed = input.trim();

  if (!trimmed) {
    throw new Error("Say something to move the story forward.");
  }

  if (trimmed.length > 600) {
    throw new Error("Keep each move under 600 characters.");
  }

  if (blockedPatterns.some((pattern) => pattern.test(trimmed))) {
    throw new Error("That input reads like prompt abuse rather than a story action.");
  }

  return trimmed;
}
