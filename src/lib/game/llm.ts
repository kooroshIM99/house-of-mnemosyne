import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";

import { getLLMConfig } from "@/lib/env";
import { wait } from "@/lib/utils";

let client: OpenAI | null = null;

function getClient() {
  if (!client) {
    const config = getLLMConfig();

    client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
    });
  }

  return client;
}

function extractJsonObject(content: string) {
  const trimmed = content.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}

async function withRetry<T>(work: () => Promise<T>, label: string) {
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await work();
    } catch (error) {
      lastError = error;
      await wait(300 * 2 ** attempt);
    }
  }

  throw new Error(
    `${label} failed after retries: ${
      lastError instanceof Error ? lastError.message : "Unknown error"
    }`,
  );
}

export async function callStructuredModel<T>({
  model,
  schema,
  schemaName,
  systemPrompt,
  userPrompt,
  previousResponseId,
}: {
  model: string;
  schema: z.ZodType<T>;
  schemaName: string;
  systemPrompt: string;
  userPrompt: string;
  previousResponseId?: string | null;
}) {
  const openai = getClient();

  try {
    const response = await withRetry(
      () =>
        openai.responses.create({
          model,
          instructions: systemPrompt,
          input: userPrompt,
          previous_response_id: previousResponseId || undefined,
          text: {
            format: zodTextFormat(schema, schemaName),
            verbosity: "medium",
          },
        }),
      "Responses API call",
    );

    const parsed = schema.parse(JSON.parse(response.output_text));
    return {
      data: parsed,
      responseId: response.id,
      provider: "responses",
    };
  } catch (responsesError) {
    const completion = await withRetry(
      () =>
        openai.chat.completions.create({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      "Chat Completions fallback",
    );

    const content = completion.choices[0]?.message?.content;

    if (!content) {
      throw responsesError;
    }

    return {
      data: schema.parse(extractJsonObject(content)),
      responseId: completion.id,
      provider: "chat.completions",
    };
  }
}
