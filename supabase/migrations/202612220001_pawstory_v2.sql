-- REVIEW on a staging copy first. Existing tables animals/journal_entries/health_reminders
-- must already exist (v1 schema). Nothing in this repo applies this migration automatically.
begin;

alter table public.journal_entries add column if not exists photo_paths text[] not null default '{}';
alter table public.health_reminders add column if not exists repeat_every_days integer;
alter table public.health_reminders add column if not exists is_done boolean not null default false;
alter table public.health_reminders alter column due_date type timestamptz using due_date::timestamptz;

-- Adopt the existing animal PK type rather than assume UUID versus bigint.
do $$
declare id_type text;
begin
  select format_type(atttypid, atttypmod) into id_type from pg_attribute
    where attrelid='public.animals'::regclass and attname='id' and not attisdropped;
  if id_type is null then raise exception 'animals.id absent'; end if;
  execute format('create table if not exists public.health_events (
    id uuid primary key default gen_random_uuid(), animal_id %s not null references public.animals(id) on delete cascade,
    source_reminder_id text, title text not null, type text, scheduled_for timestamptz,
    completed_at timestamptz not null default now())', id_type);
  execute format('create table if not exists public.weight_entries (
    id uuid primary key default gen_random_uuid(), animal_id %s not null references public.animals(id) on delete cascade,
    weight numeric not null check (weight > 0 and weight < 10000 and weight <> ''NaN''::numeric),
    measured_at timestamptz not null default now())', id_type);
end $$;

create index if not exists health_events_animal_time_idx on public.health_events(animal_id,completed_at desc);
create index if not exists weight_entries_animal_time_idx on public.weight_entries(animal_id,measured_at desc);

-- Restrictive rules also constrain any older permissive rules already in place.
alter table public.animals enable row level security;
drop policy if exists pawstory_owner_guard on public.animals;
create policy pawstory_owner_guard on public.animals as restrictive for all to public
  using (auth.uid() is not null and user_id::text=auth.uid()::text)
  with check(auth.uid() is not null and user_id::text=auth.uid()::text);
drop policy if exists pawstory_owner_allow on public.animals;
create policy pawstory_owner_allow on public.animals for all to authenticated
  using(user_id::text=auth.uid()::text) with check(user_id::text=auth.uid()::text);

do $$
declare t text;
begin
  foreach t in array array['journal_entries','health_reminders','health_events','weight_entries'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists pawstory_owner_guard on public.%I',t);
    execute format('create policy pawstory_owner_guard on public.%I as restrictive for all to public
      using(exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text))
      with check(exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text))',t);
    execute format('drop policy if exists pawstory_owner_allow on public.%I',t);
    execute format('create policy pawstory_owner_allow on public.%I for all to authenticated
      using(exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text))
      with check(exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text))',t);
  end loop;
end $$;

grant select,insert,update,delete on public.animals,public.journal_entries,public.health_reminders to authenticated;
grant select on public.health_events,public.weight_entries to authenticated;
revoke insert,update,delete on public.health_events,public.weight_entries from anon,authenticated;

-- The bucket is intentionally private. Existing v1 public URLs remain in rows and are converted
-- to signed URLs client-side; no object paths or user files are changed by the migration.
insert into storage.buckets(id,name,public) values('photos','photos',false)
on conflict(id) do update set public=false;
drop policy if exists pawstory_photos_guard on storage.objects;
create policy pawstory_photos_guard on storage.objects as restrictive for all to public
  using(bucket_id <> 'photos' or (auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text))
  with check(bucket_id <> 'photos' or (auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text));
drop policy if exists pawstory_photos_owner on storage.objects;
create policy pawstory_photos_owner on storage.objects for all to authenticated
  using(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text)
  with check(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);

-- Existing weight is an initial snapshot (historical measurement date was not in v1).
insert into public.weight_entries(animal_id,weight)
  select a.id,a.weight::numeric from public.animals a
  where a.weight is not null and a.weight::numeric>0 and a.weight::numeric<10000
    and not exists(select 1 from public.weight_entries w where w.animal_id=a.id);

create or replace function public.pawstory_weight_changed() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.weight is not null and new.weight::numeric>0 and new.weight::numeric<10000 then
    if TG_OP='INSERT' then
      insert into public.weight_entries(animal_id,weight) values(new.id,new.weight::numeric);
    elsif new.weight is distinct from old.weight then
      insert into public.weight_entries(animal_id,weight) values(new.id,new.weight::numeric);
    end if;
  end if;
  return new;
end $$;
revoke all on function public.pawstory_weight_changed() from public,anon,authenticated;
drop trigger if exists pawstory_weight_changed on public.animals;
create trigger pawstory_weight_changed after insert or update of weight on public.animals
  for each row execute function public.pawstory_weight_changed();

create or replace function public.record_animal_weight(p_animal_id text,p_weight numeric) returns void
language plpgsql security definer set search_path='' as $$
declare a public.animals%rowtype;
begin
  if auth.uid() is null or p_weight is null or p_weight<=0 or p_weight>=10000 or p_weight='NaN'::numeric then
    raise exception 'Poids invalide ou accès refusé';
  end if;
  select * into a from public.animals where id::text=p_animal_id and user_id::text=auth.uid()::text for update;
  if not found then raise exception 'Animal introuvable'; end if;
  if a.weight::numeric is not distinct from p_weight then
    insert into public.weight_entries(animal_id,weight) values(a.id,p_weight);
  else
    update public.animals set weight=p_weight where id=a.id;
  end if;
end $$;
revoke all on function public.record_animal_weight(text,numeric) from public,anon;
grant execute on function public.record_animal_weight(text,numeric) to authenticated;

-- One atomic completion, a historical event, then reschedule next occurrence (if repeated).
-- Verify the due date read by the caller so duplicate deliveries/completions cannot advance it twice.
create or replace function public.complete_health_reminder(p_reminder_id text,p_due_date timestamptz,p_next_due timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare r public.health_reminders%rowtype;
begin
  if auth.uid() is null then raise exception 'Accès refusé'; end if;
  select h.* into r from public.health_reminders h join public.animals a on a.id=h.animal_id
    where h.id::text=p_reminder_id and a.user_id::text=auth.uid()::text for update of h;
  if not found then raise exception 'Rappel introuvable'; end if;
  if r.is_done or r.due_date is distinct from p_due_date then raise exception 'Rappel déjà actualisé. Rechargez la liste.'; end if;
  if r.repeat_every_days is not null and r.repeat_every_days>0 and r.due_date is not null then
    if p_next_due is null or p_next_due<=greatest(now(),r.due_date) then raise exception 'Prochaine échéance invalide'; end if;
  elsif p_next_due is not null then raise exception 'Rappel non répétitif'; end if;
  insert into public.health_events(animal_id,source_reminder_id,title,type,scheduled_for)
    values(r.animal_id,r.id::text,r.title,r.type,r.due_date);
  update public.health_reminders set due_date=coalesce(p_next_due,due_date),is_done=(p_next_due is null) where id=r.id;
end $$;
revoke all on function public.complete_health_reminder(text,timestamptz,timestamptz) from public,anon;
grant execute on function public.complete_health_reminder(text,timestamptz,timestamptz) to authenticated;

-- Only the account-deletion Edge Function invokes this after validating the caller JWT.
create or replace function public.delete_pawstory_data(p_user_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  delete from public.health_events where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.weight_entries where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.health_reminders where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.journal_entries where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.animals where user_id::text=p_user_id::text;
end $$;
revoke all on function public.delete_pawstory_data(uuid) from public,anon,authenticated;
grant execute on function public.delete_pawstory_data(uuid) to service_role;
-- v1 client passed a user id directly. Prevent that legacy RPC from being callable by app accounts;
-- review its schema and any dependencies in staging before upgrading v1 devices.
do $$
declare p record;
begin
  for p in select oid::regprocedure as signature from pg_proc where pronamespace='public'::regnamespace and proname='delete_user_data' loop
    execute 'revoke execute on function '||p.signature||' from public, anon, authenticated';
  end loop;
end $$;

commit;
