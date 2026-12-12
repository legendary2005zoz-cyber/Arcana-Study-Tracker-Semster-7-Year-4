-- Arcana 4th Year (Semester 7) Study Tracker — Email Cross-Device Sync Table
-- Run once in Supabase SQL Editor (https://supabase.com -> Free Tier)

create table if not exists public.arcana_y4_progress (
  email text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.arcana_y4_progress enable row level security;

drop policy if exists "arcana_y4_public_rw" on public.arcana_y4_progress;
create policy "arcana_y4_public_rw"
  on public.arcana_y4_progress
  for all
  to anon, authenticated
  using (true)
  with check (true);
