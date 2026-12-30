-- SYNTHETIC schema inferred from client fields, not a production dump.
-- Real local Supabase already supplies auth/storage roles, schemas and HTTP services.
begin;
create table public.animals(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id),
 name text not null, nickname text, species text, breed text, birthdate date,
 weight numeric, vet_name text, vet_phone text, pathologies text, photo_url text,
 created_at timestamptz not null default now()
);
create table public.journal_entries(
 id uuid primary key default gen_random_uuid(), animal_id uuid not null references public.animals(id),
 title text not null, content text, emoji text, entry_date date, photo_url text,
 created_at timestamptz not null default now()
);
create table public.health_reminders(
 id uuid primary key default gen_random_uuid(), animal_id uuid not null references public.animals(id),
 title text not null,type text,due_date date,is_done boolean not null default false,
 repeat_every_days integer,created_at timestamptz not null default now()
);
grant select,insert,update,delete on public.animals,public.journal_entries,public.health_reminders to authenticated,anon;
alter table public.animals enable row level security;
alter table public.journal_entries enable row level security;
alter table public.health_reminders enable row level security;
-- Deliberately broad legacy policies: migrated restrictive policies must contain them.
create policy synthetic_legacy_animals on public.animals for all to public using(true) with check(true);
create policy synthetic_legacy_journal on public.journal_entries for all to public using(true) with check(true);
create policy synthetic_legacy_reminders on public.health_reminders for all to public using(true) with check(true);
create policy synthetic_legacy_storage on storage.objects for all to public using(true) with check(true);
insert into storage.buckets(id,name,public) values('photos','photos',true);
create function public.delete_user_data(user_id_param uuid) returns void language plpgsql as $$begin return;end;$$;
commit;
