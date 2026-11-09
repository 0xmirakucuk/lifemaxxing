-- LifeMaxxing initial schema
-- Every table is user-owned and protected by Row Level Security.
-- Rows use client-generated UUIDs so offline-created records sync idempotently.
-- Deletes are soft (deleted_at) so they propagate to other devices.
-- server_updated_at is assigned by the server and drives incremental sync.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Shared trigger: server timestamp + last-writer-wins guard
-- ---------------------------------------------------------------------------
create or replace function public.lm_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    -- Reject stale writes (an older client version must not overwrite a newer one).
    if new.updated_at < old.updated_at then
      return null;
    end if;
    if new.user_id is distinct from old.user_id then
      raise exception 'user_id cannot be changed';
    end if;
  end if;
  new.server_updated_at := date_trunc('milliseconds', clock_timestamp());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  avatar_url text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  constraint profiles_owner check (id = user_id)
);

create table public.user_preferences (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  week_start smallint not null default 1 check (week_start between 0 and 6),
  timezone text not null default 'UTC',
  haptics boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  constraint user_preferences_owner check (id = user_id)
);

create table public.notification_preferences (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  enabled boolean not null default false,
  goal_reminders boolean not null default true,
  daily_reminder_time text not null default '09:00',
  event_reminders boolean not null default true,
  timer_alerts boolean not null default true,
  weekly_review boolean not null default false,
  weekly_review_day smallint not null default 0 check (weekly_review_day between 0 and 6),
  weekly_review_time text not null default '18:00',
  quiet_start text,
  quiet_end text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  constraint notification_preferences_owner check (id = user_id)
);

create table public.life_areas (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text,
  color text not null,
  icon text not null,
  cover text not null,
  position double precision not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.tags (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Goal definitions. Scheduling/target rules are versioned in goal_rules so
-- that editing a goal never rewrites historical progress.
create table public.goals (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  area_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  type text not null check (type in ('quantitative', 'binary', 'milestone')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  start_date date not null,
  end_date date,
  reminder_time text,
  quick_amounts jsonb,
  position double precision not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (area_id, user_id) references public.life_areas (id, user_id) on delete set null (area_id),
  check (end_date is null or end_date >= start_date)
);

create table public.goal_rules (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null,
  effective_from date not null,
  recurrence jsonb not null,
  target_value double precision not null default 0 check (target_value >= 0),
  unit text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade,
  check (recurrence ? 'kind')
);

create table public.goal_tags (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null,
  tag_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (goal_id, tag_id),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.tags (id, user_id) on delete cascade
);

create table public.milestones (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  position double precision not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);

-- Historical progress, separate from goal definitions.
create table public.progress_logs (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null,
  amount double precision not null check (amount >= 0),
  occurred_at timestamptz not null,
  local_date date not null, -- calendar day in the user's time zone
  note text,
  duration_minutes double precision check (duration_minutes is null or duration_minutes >= 0),
  activity_type text,
  source text not null default 'manual' check (source in ('manual', 'quick', 'timer', 'event')),
  source_ref text, -- e.g. focus:<session id>; unique per goal to prevent double counting
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);

create table public.calendar_events (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  kind text not null default 'event' check (kind in ('event', 'task', 'focus')),
  start_at timestamptz not null,
  end_at timestamptz not null,
  all_day boolean not null default false,
  area_id uuid,
  goal_id uuid,
  reminder_minutes integer check (reminder_minutes is null or reminder_minutes >= 0),
  completed_at timestamptz,
  recurrence jsonb,
  completed_dates jsonb,
  progress_log_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (area_id, user_id) references public.life_areas (id, user_id) on delete set null (area_id),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete set null (goal_id),
  check (end_at >= start_at)
);

create table public.notes (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  body text not null default '',
  area_id uuid,
  goal_id uuid,
  category text,
  pinned boolean not null default false,
  template text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (area_id, user_id) references public.life_areas (id, user_id) on delete set null (area_id),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete set null (goal_id)
);

create table public.note_tags (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  note_id uuid not null,
  tag_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (note_id, tag_id),
  foreign key (note_id, user_id) references public.notes (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.tags (id, user_id) on delete cascade
);

create table public.focus_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid,
  event_id uuid,
  mode text not null check (mode in ('pomodoro', 'stopwatch')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  focus_seconds integer not null check (focus_seconds >= 0), -- excludes breaks and pauses
  planned_seconds integer,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete set null (goal_id)
);

-- Idempotent XP ledger: one row per (user, source_key); revoked_at instead of deletion.
create table public.xp_events (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  source_key text not null,
  amount integer not null,
  reason text not null default '',
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  unique (user_id, source_key)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index life_areas_user_position on public.life_areas (user_id, position);
create index goals_area on public.goals (area_id);
create index goals_user_archived on public.goals (user_id, archived_at);
create index goal_rules_goal on public.goal_rules (goal_id, effective_from);
create index goal_tags_tag on public.goal_tags (tag_id);
create index milestones_goal on public.milestones (goal_id);
create index progress_logs_goal_date on public.progress_logs (goal_id, local_date);
create index progress_logs_user_date on public.progress_logs (user_id, local_date);
create unique index progress_logs_source_unique on public.progress_logs (goal_id, source_ref)
  where source_ref is not null and deleted_at is null;
create index calendar_events_user_start on public.calendar_events (user_id, start_at);
create index calendar_events_goal on public.calendar_events (goal_id);
create index notes_user_updated on public.notes (user_id, updated_at desc);
create index notes_area on public.notes (area_id);
create index notes_goal on public.notes (goal_id);
create index note_tags_tag on public.note_tags (tag_id);
create index focus_sessions_user_started on public.focus_sessions (user_id, started_at);

-- Incremental sync index + trigger + RLS for every table.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_preferences', 'notification_preferences', 'life_areas', 'tags',
    'goals', 'goal_rules', 'goal_tags', 'milestones', 'progress_logs',
    'calendar_events', 'notes', 'note_tags', 'focus_sessions', 'xp_events'
  ]
  loop
    execute format('create index %I on public.%I (user_id, server_updated_at)', t || '_sync', t);
    execute format(
      'create trigger lm_before_write before insert or update on public.%I for each row execute function public.lm_before_write()',
      t
    );
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format(
      'create policy "owner can read" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "owner can insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "owner can update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "owner can delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Account deletion (called by the signed-in user only)
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;
  -- All user tables cascade from auth.users.
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
