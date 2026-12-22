-- Phase 3. Private places and optional journal coordinates. Review on staging first.
begin;
alter table public.journal_entries add column if not exists latitude numeric(8,4);
alter table public.journal_entries add column if not exists longitude numeric(8,4);
alter table public.journal_entries drop constraint if exists pawstory_journal_coordinates;
alter table public.journal_entries add constraint pawstory_journal_coordinates check(
 (latitude is null and longitude is null) or
 (latitude is not null and longitude is not null and latitude between -90 and 90 and longitude between -180 and 180)
);
create table if not exists public.pet_places(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 name text not null check(char_length(trim(name)) between 1 and 120),
 locality text check(locality is null or char_length(locality)<=160),
 category text not null check(category in('park','beach','hotel','restaurant','rental','other')),
 acceptance text not null default 'unknown' check(acceptance in('unknown','allowed','conditional','refused')),
 verified_on date,
 method text,
 notes text check(notes is null or char_length(notes)<=1000),
 favorite boolean not null default true,
 latitude numeric(8,4),
 longitude numeric(8,4),
 created_at timestamptz not null default now(),
 constraint pawstory_place_coordinates check(
    (latitude is null and longitude is null) or
    (latitude is not null and longitude is not null and latitude between -90 and 90 and longitude between -180 and 180)),
 constraint pawstory_place_has_location check(nullif(trim(locality),'') is not null or (latitude is not null and longitude is not null)),
 constraint pawstory_place_verification check(
   (acceptance='unknown' and verified_on is null and method is null)
   or (acceptance<>'unknown' and verified_on is not null and method is not null and method in('Sur place','Téléphone / message','Site officiel du lieu','Règlement municipal'))),
 constraint pawstory_place_conditions check(acceptance<>'conditional' or nullif(trim(notes),'') is not null)
);
create index if not exists pet_places_owner_idx on public.pet_places(user_id,favorite,created_at desc);
alter table public.pet_places enable row level security;
drop policy if exists pawstory_places_owner_guard on public.pet_places;
create policy pawstory_places_owner_guard on public.pet_places as restrictive for all to public
 using(auth.uid() is not null and user_id=auth.uid())
 with check(auth.uid() is not null and user_id=auth.uid());
drop policy if exists pawstory_places_owner_allow on public.pet_places;
create policy pawstory_places_owner_allow on public.pet_places for all to authenticated
 using(user_id=auth.uid()) with check(user_id=auth.uid());
grant select,insert,update,delete on public.pet_places to authenticated;
revoke all on public.pet_places from anon;
-- Account deletion also clears saved private localities and notes, not only animal-linked data.
create or replace function public.delete_pawstory_data(p_user_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  delete from public.pet_places where user_id=p_user_id;
  delete from public.health_documents where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.health_events where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.weight_entries where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.health_reminders where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.journal_entries where animal_id in(select id from public.animals where user_id::text=p_user_id::text);
  delete from public.animals where user_id::text=p_user_id::text;
end $$;
revoke all on function public.delete_pawstory_data(uuid) from public,anon,authenticated;
grant execute on function public.delete_pawstory_data(uuid) to service_role;
commit;
