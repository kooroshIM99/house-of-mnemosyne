![House of Mnemosyne: architecture overview](docs/assets/overview.svg)

# House of Mnemosyne

**A playable AI mystery with authored rules, persistent memory, and a deterministic fallback.**

Next.js · TypeScript · Supabase · Postgres/RLS · Structured LLM Output

A single-player mystery presented as an interactive dossier. Investigate scenes, collect clues, track suspects, and continue a saved case. Model-generated narration sits inside an authored campaign and deterministic rules rather than controlling the entire world state.

## Architecture

```mermaid
flowchart TD
  Player[Player action] --> API[Authenticated turn API]
  API --> Rules[Campaign and world-state rules]
  Rules --> Narrator[Structured model turn]
  Narrator --> Validate[Validate output and apply rules]
  Narrator -. unavailable or invalid .-> Fallback[Deterministic narrator]
  Fallback --> Validate
  Validate --> State[Transcript, clues, suspects, and memory]
  State --> Store[(Supabase or local demo storage)]
  Store --> API
```

## Implemented experience

- Dossier play screen with transcript, suggested actions, clues, suspects, and a memory timeline.
- Resumable and archivable runs.
- Magic-link and Google sign-in through Supabase.
- Structured model turns, recap compaction, and episodic memory.
- Authenticated API boundaries, rate limiting, and prompt-abuse guards.
- Local demo mode with a deterministic narrator fallback.

## Quick start

Use a Node.js release supported by the pinned Next.js version.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000` and choose **Enter demo mode** when Supabase is not configured. Local demo saves use `work/demo-db.json`. With no usable model response, the fallback narrator keeps the run playable.

For live narration, configure `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL_NAME`, and `LLM_SUPPORT_MODEL_NAME`. For Supabase persistence and sign-in:

1. Create a Supabase project and enable the desired authentication providers.
2. Apply [schema.sql](supabase/schema.sql).
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL`.
4. Configure the local authentication callback at `/auth/callback`.

Server-side model credentials belong in the `LLM_*` variables, never in `NEXT_PUBLIC_*` variables.

## Verification

```bash
npm run test
npm run lint
npm run build
```

**Recorded local audit — 2026-12-03:** 4 tests in 3 files passed. The verified cases cover rules, memory, and world state. Supabase authorization, browser flows, and live narrative quality were not end-to-end tested in that audit; lint and build were not freshly rerun.

## Engineering choices

**Authored rails:** the campaign and state model constrain what a generated turn can change.

**Recoverable sessions:** transcripts and memory let a case continue across visits.

**Playable degradation:** a deterministic fallback preserves the interaction when the provider fails, while avoiding a dependency on a continuously available model for a local demo.

## Explore the implementation

- [Campaign and domain types](src/lib/domain/).
- [Game rules and memory](src/lib/game/).
- [Run APIs](src/app/api/runs/).
- [Dossier UI](src/components/run-playground.tsx).

This is a working prototype with one authored campaign. Its tests demonstrate rule behavior, not an open-ended claim that generated stories remain consistent indefinitely.
