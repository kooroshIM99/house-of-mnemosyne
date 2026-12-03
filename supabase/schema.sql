create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  alias text not null,
  pronouns text not null default 'unspecified',
  created_at timestamptz not null default now()
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  campaign_id text not null,
  current_scene_id text not null,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  ending_id text,
  previous_response_id text,
  turn_count integer not null default 0,
  recap_summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.turns (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs (id) on delete cascade,
  turn_index integer not null,
  player_input text not null,
  narration text not null,
  structured_outcome jsonb not null,
  created_at timestamptz not null default now(),
  unique (run_id, turn_index)
);

create table if not exists public.memory_items (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs (id) on delete cascade,
  summary text not null,
  tags text[] not null default '{}',
  related_scene_id text,
  salience integer not null default 1 check (salience between 1 and 5),
  status text not null default 'active' check (status in ('active', 'resolved', 'hidden')),
  created_at timestamptz not null default now(),
  search_document tsvector generated always as (
    to_tsvector('english', coalesce(summary, '') || ' ' || array_to_string(tags, ' '))
  ) stored
);

create table if not exists public.world_state (
  run_id uuid primary key references public.runs (id) on delete cascade,
  clues jsonb not null default '[]'::jsonb,
  inventory jsonb not null default '[]'::jsonb,
  npc_states jsonb not null default '{}'::jsonb,
  flags jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists memory_items_run_id_created_at_idx
  on public.memory_items (run_id, created_at desc);

create index if not exists memory_items_search_document_idx
  on public.memory_items using gin (search_document);

create index if not exists runs_user_id_updated_at_idx
  on public.runs (user_id, updated_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists runs_touch_updated_at on public.runs;
create trigger runs_touch_updated_at
before update on public.runs
for each row
execute function public.touch_updated_at();

drop trigger if exists world_state_touch_updated_at on public.world_state;
create trigger world_state_touch_updated_at
before update on public.world_state
for each row
execute function public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.runs enable row level security;
alter table public.turns enable row level security;
alter table public.memory_items enable row level security;
alter table public.world_state enable row level security;

create policy "profiles_select_own"
on public.profiles
for select
using (auth.uid() = id);

create policy "profiles_insert_own"
on public.profiles
for insert
with check (auth.uid() = id);

create policy "profiles_update_own"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "runs_rw_own"
on public.runs
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "turns_rw_own"
on public.turns
for all
using (
  exists (
    select 1
    from public.runs
    where runs.id = turns.run_id and runs.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.runs
    where runs.id = turns.run_id and runs.user_id = auth.uid()
  )
);

create policy "memory_items_rw_own"
on public.memory_items
for all
using (
  exists (
    select 1
    from public.runs
    where runs.id = memory_items.run_id and runs.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.runs
    where runs.id = memory_items.run_id and runs.user_id = auth.uid()
  )
);

create policy "world_state_rw_own"
on public.world_state
for all
using (
  exists (
    select 1
    from public.runs
    where runs.id = world_state.run_id and runs.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.runs
    where runs.id = world_state.run_id and runs.user_id = auth.uid()
  )
);

create or replace function public.rank_run_memories(
  p_run_id uuid,
  p_query text,
  p_tags text[],
  p_limit integer default 5
)
returns setof public.memory_items
language sql
security invoker
stable
as $$
  with allowed_run as (
    select id
    from public.runs
    where id = p_run_id and user_id = auth.uid()
  )
  select memory_items.*
  from public.memory_items, allowed_run
  where memory_items.run_id = allowed_run.id
  order by
    ts_rank(
      memory_items.search_document,
      websearch_to_tsquery('english', coalesce(p_query, ''))
    ) desc,
    (
      select count(*)
      from unnest(coalesce(p_tags, '{}')) as requested(tag)
      where requested.tag = any(memory_items.tags)
    ) desc,
    memory_items.salience desc,
    memory_items.created_at desc
  limit greatest(p_limit, 1);
$$;

create or replace function public.commit_turn(
  p_run_id uuid,
  p_turn_index integer,
  p_player_input text,
  p_narration text,
  p_structured_outcome jsonb,
  p_current_scene_id text,
  p_status text,
  p_ending_id text,
  p_previous_response_id text,
  p_recap_summary text,
  p_clues jsonb,
  p_inventory jsonb,
  p_npc_states jsonb,
  p_flags jsonb,
  p_memories jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security invoker
as $$
declare
  memory_row jsonb;
begin
  if not exists (
    select 1
    from public.runs
    where id = p_run_id and user_id = auth.uid()
  ) then
    raise exception 'run not accessible';
  end if;

  insert into public.turns (
    run_id,
    turn_index,
    player_input,
    narration,
    structured_outcome
  )
  values (
    p_run_id,
    p_turn_index,
    p_player_input,
    p_narration,
    p_structured_outcome
  );

  update public.runs
  set
    current_scene_id = p_current_scene_id,
    status = p_status,
    ending_id = p_ending_id,
    previous_response_id = p_previous_response_id,
    recap_summary = p_recap_summary,
    turn_count = p_turn_index
  where id = p_run_id;

  insert into public.world_state (
    run_id,
    clues,
    inventory,
    npc_states,
    flags
  )
  values (
    p_run_id,
    p_clues,
    p_inventory,
    p_npc_states,
    p_flags
  )
  on conflict (run_id) do update
  set
    clues = excluded.clues,
    inventory = excluded.inventory,
    npc_states = excluded.npc_states,
    flags = excluded.flags;

  for memory_row in select * from jsonb_array_elements(coalesce(p_memories, '[]'::jsonb))
  loop
    insert into public.memory_items (
      run_id,
      summary,
      tags,
      related_scene_id,
      salience,
      status
    )
    values (
      p_run_id,
      memory_row ->> 'summary',
      coalesce(
        array(select jsonb_array_elements_text(memory_row -> 'tags')),
        '{}'
      ),
      coalesce(memory_row ->> 'relatedSceneId', memory_row ->> 'related_scene_id'),
      greatest(1, least(5, coalesce((memory_row ->> 'salience')::integer, 1))),
      'active'
    );
  end loop;

  return jsonb_build_object('ok', true);
end;
$$;
