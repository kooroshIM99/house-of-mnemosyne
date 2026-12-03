import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function dedupeStrings(values: string[]) {
  return [...new Set(values.filter(Boolean).map((value) => value.trim()))];
}

export function chunkText(text: string, size = 120) {
  const normalized = text.trim();
  if (!normalized) {
    return [];
  }

  const chunks: string[] = [];
  let current = "";

  for (const word of normalized.split(/\s+/)) {
    if (`${current} ${word}`.trim().length > size && current) {
      chunks.push(`${current} `);
      current = word;
      continue;
    }

    current = `${current} ${word}`.trim();
  }

  if (current) {
    chunks.push(`${current} `);
  }

  return chunks;
}

export function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function titleCase(value: string) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
