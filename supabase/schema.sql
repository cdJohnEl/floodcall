-- FloodCall database. Run once in the Supabase SQL editor.
-- Browsers never touch these tables: row-level security is on with no policies,
-- so only our server (service role key) can read or write.
create table if not exists river_points (
  id text primary key, lat double precision not null, lon double precision not null, river text not null,
  threshold_2y int not null, threshold_5y int not null, threshold_20y int not null,
  years_used int not null, confidence text not null check (confidence in ('standard','lower')), detail jsonb not null default '{}');
create table if not exists communities (
  id text primary key, name text not null, state text not null, lga text, lat double precision not null, lon double precision not null,
  osm_id text, river_point_id text not null references river_points(id), snap_km real not null, safe jsonb not null);
create table if not exists households (
  id text not null, session_id uuid not null default '00000000-0000-0000-0000-000000000000', -- the zero id marks shared seed data
  community_id text not null references communities(id), name text not null, language text not null check (language in ('ha','yo','ig','pcm','en')),
  adults int not null, children int not null default 0, elderly int not null default 0, disabled int not null default 0,
  livestock text, boat boolean not null default false, lat double precision not null, lon double precision not null,
  safe_km real not null, dir text not null, is_fictional boolean not null default true, created_at timestamptz not null default now(),
  primary key (session_id, id));
create table if not exists alerts (
  community_id text not null references communities(id), mode text not null check (mode in ('live','replay')), fired_on date not null,
  level int not null check (level between 1 and 3), flow int not null, certainty real, certainty_kind text not null check (certainty_kind in ('threshold','forecast')),
  primary key (community_id, mode, level, fired_on));
create table if not exists plans (
  session_id uuid not null, household_id text not null, kind text not null check (kind in ('warning','danger')), language text not null,
  plan jsonb not null, source text not null check (source in ('claude','template')), problems jsonb not null default '[]',
  native_reviewed boolean not null default false, created_at timestamptz not null default now(), primary key (session_id, household_id, kind));
create table if not exists calls (
  id bigint generated always as identity primary key, session_id uuid not null, household_id text not null,
  kind text not null check (kind in ('warning','danger')), answer text not null check (answer in ('heard','needs_help','no_answer','helped')),
  day int not null, created_at timestamptz not null default now());
create index if not exists calls_session on calls (session_id, household_id);
create table if not exists alert_outcomes (
  session_id uuid not null, community_id text not null references communities(id), outcome text not null check (outcome in ('flooded','no_flood','unknown')),
  updated_at timestamptz not null default now(), primary key (session_id, community_id));

alter table river_points enable row level security; alter table communities enable row level security; alter table households enable row level security;
alter table alerts enable row level security; alter table plans enable row level security; alter table calls enable row level security; alter table alert_outcomes enable row level security;
