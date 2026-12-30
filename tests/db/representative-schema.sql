-- Synthetic PostgreSQL representation of the minimum v1 tables. Does not emulate Supabase Auth or its Storage HTTP service.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
-- Fictitious Auth IDs only, for current-account RLS checks.
create table auth.users(id uuid primary key);
insert into auth.users(id) values ('20000000-0000-0000-0000-000000000001'),('20000000-0000-0000-0000-000000000002'),('21000000-0000-0000-0000-000000000001'),('21000000-0000-0000-0000-000000000002'),('45000000-0000-0000-0000-000000000001'),('45000000-0000-0000-0000-000000000002');
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
grant usage on schema auth to public;
create schema storage;
create table storage.buckets(id text primary key,name text not null,public boolean not null default false,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text not null,unique(bucket_id,name));
create function storage.foldername(name text) returns text[] language sql immutable as $$
 select (string_to_array(name,'/'))[1:cardinality(string_to_array(name,'/'))-1]
$$;
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated,service_role;
grant select,insert,update,delete on storage.objects to anon,authenticated,service_role;
-- Intentionally broad old policies to ensure new restrictive policies actually protect rows.
create policy legacy_object_access on storage.objects to public using(true) with check(true);
create table public.animals(id uuid primary key default gen_random_uuid(),user_id uuid not null,name text not null,species text,weight numeric,photo_url text);
create table public.journal_entries(id uuid primary key default gen_random_uuid(),animal_id uuid not null references animals(id),title text not null,content text,emoji text,entry_date date,photo_url text);
create table public.health_reminders(id uuid primary key default gen_random_uuid(),animal_id uuid not null references animals(id),title text not null,type text,due_date date,is_done boolean not null default false,repeat_every_days integer);
grant select,insert,update,delete on animals,journal_entries,health_reminders to authenticated,anon;
alter table public.animals enable row level security;
alter table public.journal_entries enable row level security;
alter table public.health_reminders enable row level security;
create policy legacy_open_animals on public.animals for all to public using(true) with check(true);
create policy legacy_open_journal on public.journal_entries for all to public using(true) with check(true);
create policy legacy_open_health on public.health_reminders for all to public using(true) with check(true);
create function public.delete_user_data(user_id_param uuid) returns void language plpgsql as $$begin return; end;$$;
insert into storage.buckets(id,name,public) values('photos','photos',true);
