const publicEnvKeys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
] as const;

type PublicEnvKey = (typeof publicEnvKeys)[number];

export function hasSupabaseConfig() {
  return publicEnvKeys.every((key) => Boolean(process.env[key]));
}

export function hasLLMConfig() {
  return Boolean(
    process.env.LLM_API_KEY &&
      process.env.LLM_BASE_URL &&
      process.env.LLM_MODEL_NAME,
  );
}

export function getPublicSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export function getSupabaseConfig() {
  if (!hasSupabaseConfig()) {
    throw new Error(
      "Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
  } satisfies Record<PublicEnvKey, string>;
}

export function getLLMConfig() {
  if (!hasLLMConfig()) {
    throw new Error(
      "Missing LLM env vars. Set LLM_BASE_URL, LLM_API_KEY, and LLM_MODEL_NAME.",
    );
  }

  return {
    baseUrl: process.env.LLM_BASE_URL as string,
    apiKey: process.env.LLM_API_KEY as string,
    modelName: process.env.LLM_MODEL_NAME as string,
    supportModelName:
      process.env.LLM_SUPPORT_MODEL_NAME || (process.env.LLM_MODEL_NAME as string),
  };
}
