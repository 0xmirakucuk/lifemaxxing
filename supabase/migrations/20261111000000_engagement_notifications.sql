-- Engagement notification preferences (streak reminder, come-back nudges, smart timing).
-- Run once in the Supabase SQL editor (or `npx supabase db push`) before shipping a build
-- that includes them; otherwise syncing notification preferences fails on unknown columns.
-- Nullable on purpose: rows created before v2 sync null, which the app treats as on.
alter table public.notification_preferences
  add column if not exists streak_reminders boolean default true,
  add column if not exists comeback_nudges boolean default true,
  add column if not exists smart_timing boolean default true;
