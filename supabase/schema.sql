-- ============================================================
--  MENDAKI × TCS · AI Immersion Registration — database schema
--  Run this ONCE in your Supabase project:
--    Dashboard → SQL Editor → New query → paste all → Run
-- ============================================================

-- 1. TABLES ---------------------------------------------------
create table if not exists public.registrations (
  id          uuid primary key default gen_random_uuid(),
  mentor_name text not null,
  table_group text not null,
  session     text,
  created_at  timestamptz not null default now()
);

-- For projects created before the `session` column existed:
alter table public.registrations add column if not exists session text;

create table if not exists public.students (
  id              uuid primary key default gen_random_uuid(),
  registration_id uuid not null
                  references public.registrations(id) on delete cascade,
  name            text not null,
  school          text not null,
  email           text not null
);

create index if not exists students_registration_id_idx
  on public.students(registration_id);

-- 2. ROW LEVEL SECURITY --------------------------------------
-- Anonymous visitors get NO direct table access. They can only
-- submit through the submit_registration() function below.
-- Signed-in facilitators can read and delete everything.
alter table public.registrations enable row level security;
alter table public.students      enable row level security;

drop policy if exists "facilitator read registrations"   on public.registrations;
drop policy if exists "facilitator delete registrations" on public.registrations;
drop policy if exists "facilitator read students"        on public.students;
drop policy if exists "facilitator delete students"      on public.students;

create policy "facilitator read registrations"
  on public.registrations for select to authenticated using (true);
create policy "facilitator delete registrations"
  on public.registrations for delete to authenticated using (true);

create policy "facilitator read students"
  on public.students for select to authenticated using (true);
create policy "facilitator delete students"
  on public.students for delete to authenticated using (true);

-- 3. ANONYMOUS SUBMIT FUNCTION -------------------------------
-- SECURITY DEFINER: runs as the table owner so the insert
-- succeeds even though anon has no direct insert rights.
-- Drop the previous signature (before `session` existed) so the new one replaces it.
drop function if exists public.submit_registration(text, text, jsonb);

create or replace function public.submit_registration(
  p_mentor_name text,
  p_table_group text,
  p_session     text,
  p_students    jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  s      jsonb;
begin
  if coalesce(trim(p_mentor_name), '') = ''
     or coalesce(trim(p_table_group), '') = '' then
    raise exception 'Mentor name and table/group are required';
  end if;

  insert into public.registrations (mentor_name, table_group, session)
  values (trim(p_mentor_name), trim(p_table_group), nullif(trim(p_session), ''))
  returning id into new_id;

  for s in select * from jsonb_array_elements(coalesce(p_students, '[]'::jsonb))
  loop
    if coalesce(trim(s->>'name'), '') <> '' then
      insert into public.students (registration_id, name, school, email)
      values (
        new_id,
        trim(s->>'name'),
        trim(s->>'school'),
        trim(s->>'email')
      );
    end if;
  end loop;

  return new_id;
end;
$$;

revoke all on function public.submit_registration(text, text, text, jsonb) from public;
grant execute on function public.submit_registration(text, text, text, jsonb)
  to anon, authenticated;

-- 4. LIVE UPDATES (optional) ---------------------------------
-- Lets the facilitator's list update in real time as mentors
-- submit. Safe to skip; a Refresh button also works.
-- Idempotent: only adds each table if it isn't already published,
-- so re-running this whole script never errors.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'registrations'
  ) then
    alter publication supabase_realtime add table public.registrations;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'students'
  ) then
    alter publication supabase_realtime add table public.students;
  end if;
end $$;
