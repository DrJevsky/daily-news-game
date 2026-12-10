-- Toppliste for nyhetsspill.no
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run. Safe to run again.
--
-- The browser never touches the tables directly. Row Level Security is on with no policies, and the
-- anon role only gets EXECUTE on three functions:
--   lb_start_run(game, player)               → run id, called when a round starts
--   lb_submit(run, player, name, score)      → saves the score if it passes the checks, returns rank
--   lb_top(game, period, player, limit)      → top list for 'day' (Oslo date) or 'all'
-- Checks: the run must have been started by the server for this game and player, be unused and under
-- 3 hours old, have lasted at least min_seconds, and the score must be under the game's limits.
-- A determined cheater can still fake a score within those limits; this stops the obvious ones.

create extension if not exists pgcrypto;

-- Per-game limits. A game without a row gets the defaults in lb_submit.
create table if not exists public.lb_games (
  slug         text primary key,
  max_score    bigint,            -- hard ceiling (null = 10 000 000)
  max_per_sec  numeric,           -- score can't grow faster than this per second of real play (null = no check)
  min_seconds  int not null default 5,
  hidden       boolean not null default false   -- true = stop accepting and showing scores
);

create table if not exists public.lb_runs (
  id          uuid primary key default gen_random_uuid(),
  game        text not null,
  player      uuid not null,
  started_at  timestamptz not null default now(),
  used        boolean not null default false
);
create index if not exists lb_runs_player_idx on public.lb_runs (player, started_at desc);

-- One row per player, game and Oslo day: their best score that day.
create table if not exists public.lb_scores (
  id          bigint generated always as identity primary key,
  game        text not null,
  day         date not null,
  player      uuid not null,
  name        text not null,
  score       bigint not null check (score >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (game, day, player)
);
create index if not exists lb_scores_rank_idx on public.lb_scores (game, day, score desc);
create index if not exists lb_scores_all_idx on public.lb_scores (game, score desc);

alter table public.lb_games  enable row level security;
alter table public.lb_runs   enable row level security;
alter table public.lb_scores enable row level security;
revoke all on public.lb_games, public.lb_runs, public.lb_scores from anon, authenticated;

-- Today's date in Norway.
create or replace function public.lb_today() returns date
language sql stable set search_path = public as $$
  select (now() at time zone 'Europe/Oslo')::date
$$;

-- Clean up a nickname: trim, squeeze spaces, allowed characters only, 2–16 long, no obvious slurs.
create or replace function public.lb_clean_name(p_name text) returns text
language plpgsql immutable set search_path = public as $$
declare n text;
begin
  n := regexp_replace(coalesce(p_name, ''), '[^[:alnum:] æøåÆØÅäöüÄÖÜéÉ._-]', '', 'g');
  n := btrim(regexp_replace(n, '\s+', ' ', 'g'));
  if char_length(n) < 2 then return null; end if;
  n := left(n, 16);
  if lower(n) ~ '(neger|nigg|hore|faen|fitte|kuk|pikk|homo|jævl|jaevl|fuck|cunt|nazi|hitler)' then return null; end if;
  return n;
end $$;

create or replace function public.lb_start_run(p_game text, p_player uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; recent int;
begin
  if p_game !~ '^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,60}$' or p_player is null then
    raise exception 'bad request' using errcode = '22023';
  end if;
  if exists (select 1 from lb_games where slug = p_game and hidden) then return null; end if;
  select count(*) into recent from lb_runs where player = p_player and started_at > now() - interval '10 minutes';
  if recent >= 40 then raise exception 'too many runs' using errcode = '22023'; end if;
  insert into lb_runs (game, player) values (p_game, p_player) returning id into rid;
  -- keep the runs table small
  delete from lb_runs where started_at < now() - interval '2 days';
  return rid;
end $$;

create or replace function public.lb_submit(p_run uuid, p_player uuid, p_name text, p_score bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r lb_runs; g lb_games; n text; secs numeric; d date := lb_today();
  prev bigint; my_best bigint; my_rank int; total int;
begin
  n := lb_clean_name(p_name);
  if n is null then return jsonb_build_object('ok', false, 'reason', 'name'); end if;

  select * into r from lb_runs where id = p_run and player = p_player for update;
  if not found or r.used or r.started_at < now() - interval '3 hours' then
    return jsonb_build_object('ok', false, 'reason', 'run');
  end if;
  update lb_runs set used = true where id = r.id;

  select * into g from lb_games where slug = r.game;
  if g.hidden then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  secs := extract(epoch from now() - r.started_at);
  if p_score is null or p_score < 0
     or secs < coalesce(g.min_seconds, 5)
     or p_score > coalesce(g.max_score, 10000000)
     or (g.max_per_sec is not null and p_score > g.max_per_sec * secs + 50) then
    return jsonb_build_object('ok', false, 'reason', 'score');
  end if;

  select score into prev from lb_scores where game = r.game and day = d and player = p_player;
  insert into lb_scores (game, day, player, name, score) values (r.game, d, p_player, n, p_score)
  on conflict (game, day, player) do update
    set name = excluded.name, updated_at = now(),
        score = greatest(lb_scores.score, excluded.score);

  select score into my_best from lb_scores where game = r.game and day = d and player = p_player;
  select count(*) + 1 into my_rank from lb_scores where game = r.game and day = d and score > my_best;
  select count(*) into total from lb_scores where game = r.game and day = d;
  return jsonb_build_object('ok', true, 'rank', my_rank, 'total', total, 'best', my_best,
                            'improved', prev is null or p_score > prev);
end $$;

-- Top list. period 'day' = today in Norway, 'all' = each player's best day ever.
-- Returns the top p_limit rows, plus the asking player's own row if they're further down.
create or replace function public.lb_top(p_game text, p_period text default 'day', p_player uuid default null, p_limit int default 10)
returns table (rank bigint, name text, score bigint, me boolean)
language sql stable security definer set search_path = public as $$
  with src as (
    select distinct on (s.player) s.player, s.name, s.score, s.updated_at
    from lb_scores s
    where s.game = p_game
      and (p_period = 'all' or s.day = lb_today())
      and not exists (select 1 from lb_games g where g.slug = p_game and g.hidden)
    order by s.player, s.score desc, s.updated_at
  ), ranked as (
    select rank() over (order by src.score desc) as rank,
           row_number() over (order by src.score desc, src.updated_at) as pos,
           src.name, src.score, src.player
    from src
  )
  select ranked.rank, ranked.name, ranked.score, (p_player is not null and ranked.player = p_player) as me
  from ranked
  where ranked.pos <= least(greatest(coalesce(p_limit, 10), 1), 50)
     or (p_player is not null and ranked.player = p_player)
  order by ranked.pos
$$;

revoke all on function public.lb_today(), public.lb_clean_name(text) from public, anon, authenticated;
revoke all on function public.lb_start_run(text, uuid), public.lb_submit(uuid, uuid, text, bigint),
                       public.lb_top(text, text, uuid, int) from public;
grant execute on function public.lb_start_run(text, uuid), public.lb_submit(uuid, uuid, text, bigint),
                          public.lb_top(text, text, uuid, int) to anon, authenticated;

-- Limits for the games so far (generous; tighten if you see silly scores).
insert into public.lb_games (slug, max_score, max_per_sec, min_seconds) values
  ('2026-12-09-glatt-fore',        2000000, 1000, 10),  -- distance; top speed is about 720 units/s
  ('2026-12-09-andoya-oppskyting',  100000,  200, 20),  -- an orbit is worth ~2 500 and takes ~30 s
  ('2026-12-10-fiskelasset',         12000,   80, 15)   -- 125 fish, max 50 points each
on conflict (slug) do nothing;
