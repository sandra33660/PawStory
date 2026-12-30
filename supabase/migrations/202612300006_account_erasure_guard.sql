-- Regression hardening of account erasure. No existing data is changed by this migration.
-- Staging first. A deleted/erasing account must not write new data using a still-unexpired JWT.
begin;
create schema if not exists pawstory_private;
revoke all on schema pawstory_private from public,anon,authenticated;
create table if not exists pawstory_private.deleting_accounts(
  user_id uuid primary key references auth.users(id) on delete cascade,
  started_at timestamptz not null default now()
);
alter table pawstory_private.deleting_accounts enable row level security;
revoke all on table pawstory_private.deleting_accounts from public,anon,authenticated;

-- Per-account transaction locks drain database requests already in progress before erasure starts.
-- The VOLATILE function explicitly checks current account state after taking its lock.
create or replace function public.pawstory_active_account() returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then return false;end if;
 perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended(uid::text,368122560));
 return exists(select 1 from auth.users u where u.id=uid)
   and not exists(select 1 from pawstory_private.deleting_accounts d where d.user_id=uid);
end $$;
revoke all on function public.pawstory_active_account() from public,anon,authenticated;
grant execute on function public.pawstory_active_account() to anon,authenticated,service_role;

create or replace function public.begin_pawstory_deletion(p_user_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if p_user_id is null then raise exception 'Compte invalide';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text,368122560));
 if not exists(select 1 from auth.users where id=p_user_id) then raise exception 'Compte introuvable';end if;
 insert into pawstory_private.deleting_accounts(user_id) values(p_user_id) on conflict(user_id) do nothing;
end $$;
revoke all on function public.begin_pawstory_deletion(uuid) from public,anon,authenticated;
grant execute on function public.begin_pawstory_deletion(uuid) to service_role;

do $$
declare t text;
begin
 foreach t in array array['animals','journal_entries','health_reminders','health_events','weight_entries','health_documents','pet_places'] loop
  execute format('drop policy if exists pawstory_active_account_guard on public.%I',t);
  execute format('create policy pawstory_active_account_guard on public.%I as restrictive for all to public
    using ((select public.pawstory_active_account())) with check ((select public.pawstory_active_account()))',t);
 end loop;
end $$;
drop policy if exists pawstory_active_account_storage_guard on storage.objects;
create policy pawstory_active_account_storage_guard on storage.objects as restrictive for all to public
 using(bucket_id not in ('photos','health-documents') or (select public.pawstory_active_account()))
 with check(bucket_id not in ('photos','health-documents') or (select public.pawstory_active_account()));

-- New writes must use the app's single owner folder; legacy nested objects can still be read
-- and removed by their owner without moving or deleting historical files.
drop policy if exists pawstory_photo_path_insert on storage.objects;
create policy pawstory_photo_path_insert on storage.objects as restrictive for insert to public
 with check(bucket_id<>'photos' or (
  cardinality(string_to_array(name,'/'))=2 and split_part(name,'/',2) not in ('','.','..')
 ));
drop policy if exists pawstory_photo_path_update on storage.objects;
create policy pawstory_photo_path_update on storage.objects as restrictive for update to public
 with check(bucket_id<>'photos' or (
  cardinality(string_to_array(name,'/'))=2 and split_part(name,'/',2) not in ('','.','..')
 ));

-- Account-state checks also apply to RPCs which run as SECURITY DEFINER and bypass RLS.
create or replace function public.record_animal_weight(p_animal_id text,p_weight numeric) returns void
language plpgsql security definer set search_path='' as $$
declare a public.animals%rowtype;
begin
  if not public.pawstory_active_account() or p_weight is null or p_weight<=0 or p_weight>=10000 or p_weight='NaN'::numeric then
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

create or replace function public.complete_health_reminder(p_reminder_id text,p_due_date timestamptz,p_next_due timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare r public.health_reminders%rowtype;
begin
  if not public.pawstory_active_account() then raise exception 'Accès refusé'; end if;
  select h.* into r from public.health_reminders h join public.animals a on a.id=h.animal_id
    where h.id::text=p_reminder_id and a.user_id::text=auth.uid()::text
      and a.archived_at is null and not a.care_paused for update of h, a;
  if not found then raise exception 'Rappel introuvable ou en pause'; end if;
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

commit;
