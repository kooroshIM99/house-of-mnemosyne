import { z } from "zod";

export const turnOutputSchema = z.object({
  narration: z.string().min(80).max(2200),
  suggestedActions: z.array(z.string().min(6).max(120)).min(2).max(4),
  memoryCandidates: z
    .array(
      z.object({
        summary: z.string().min(20).max(220),
        tags: z.array(z.string().min(2).max(40)).min(1).max(5),
        salience: z.number().int().min(1).max(5),
        relatedSceneId: z.string().min(2).max(120).nullable().optional(),
      }),
    )
    .max(4),
  worldUpdates: z.object({
    cluesAdded: z.array(z.string()).max(4),
    inventoryAdded: z.array(z.string()).max(3),
    flagsSet: z.array(z.string()).max(6),
    suspectNotes: z.record(z.string(), z.array(z.string()).max(3)),
    suspectTrustDeltas: z.record(z.string(), z.number().int().min(-2).max(2)),
  }),
  sceneTransition: z.string().nullable(),
  endingTrigger: z
    .enum(["break-the-bell", "join-the-archive", "feed-the-moth"])
    .nullable(),
});

export const summaryOutputSchema = z.object({
  recapSummary: z.string().min(80).max(700),
  memoryCandidates: z
    .array(
      z.object({
        summary: z.string().min(20).max(220),
        tags: z.array(z.string().min(2).max(40)).min(1).max(4),
        salience: z.number().int().min(1).max(5),
        relatedSceneId: z.string().nullable().optional(),
      }),
    )
    .max(3),
});

export type TurnOutput = z.infer<typeof turnOutputSchema>;
export type SummaryOutput = z.infer<typeof summaryOutputSchema>;
