-- Phase 2. Run only on a staging copy after reviewing the v1 schema and Phase 1.
begin;
alter table public.animals add column if not exists archived_at timestamptz;
alter table public.animals add column if not exists archive_mode text;
alter table public.animals add column if not exists care_paused boolean not null default false;
alter table public.animals add column if not exists hide_memories boolean not null default false;
alter table public.animals drop constraint if exists pawstory_archive_consistency;
alter table public.animals add constraint pawstory_archive_consistency check(
  (archived_at is null and archive_mode is null)
  or (archived_at is not null and archive_mode is not null and archive_mode in('archive','memorial') and care_paused and hide_memories)
);
alter table public.journal_entries add column if not exists event_kind text not null default 'Souvenir';
alter table public.journal_entries add column if not exists location_label text;
alter table public.journal_entries drop constraint if exists pawstory_event_kind;
alter table public.journal_entries add constraint pawstory_event_kind check(event_kind in('Souvenir','Adoption','Anniversaire','Première fois','Balade / aventure','Étape de vie'));
alter table public.journal_entries drop constraint if exists pawstory_location_length;
alter table public.journal_entries add constraint pawstory_location_length check(location_label is null or char_length(location_label)<=120);

-- Preserve existing reminders, but prevent creation/edit/completion while archived or paused.
-- Reading and deleting the owner's past reminders remains possible.
drop policy if exists pawstory_care_insert on public.health_reminders;
create policy pawstory_care_insert on public.health_reminders as restrictive for insert to public
  with check(exists(select 1 from public.animals a where a.id=animal_id and a.archived_at is null and not a.care_paused));
drop policy if exists pawstory_care_update on public.health_reminders;
create policy pawstory_care_update on public.health_reminders as restrictive for update to public
  using(exists(select 1 from public.animals a where a.id=animal_id and a.archived_at is null and not a.care_paused))
  with check(exists(select 1 from public.animals a where a.id=animal_id and a.archived_at is null and not a.care_paused));

create or replace function public.complete_health_reminder(p_reminder_id text,p_due_date timestamptz,p_next_due timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare r public.health_reminders%rowtype;
begin
  if auth.uid() is null then raise exception 'Accès refusé'; end if;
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

-- Private health files: opaque paths, bounded size, only PDF/JPEG/PNG, no public URL.
do $$
declare animal_id_type text;
begin
 select format_type(atttypid,atttypmod) into animal_id_type from pg_attribute
  where attrelid='public.animals'::regclass and attname='id' and not attisdropped;
 if animal_id_type is null then raise exception 'animals.id absent';end if;
 execute format('create table if not exists public.health_documents(
   id uuid primary key default gen_random_uuid(),
   animal_id %s not null references public.animals(id) on delete cascade,
   title text not null check(char_length(trim(title)) between 1 and 150),
   kind text not null check(kind in(''Ordonnance'',''Facture vétérinaire'',''Résultats / analyses'',''Carnet / certificat'',''Autre'')),
   document_date date,
   storage_path text not null unique,
   file_name text not null check(char_length(file_name)<=120),
   mime_type text not null check(mime_type in(''application/pdf'',''image/jpeg'',''image/png'')),
   byte_size integer not null check(byte_size between 1 and 10485760),
   created_at timestamptz not null default now())',animal_id_type);
end $$;
create index if not exists health_documents_animal_date_idx on public.health_documents(animal_id,document_date desc);
alter table public.health_documents enable row level security;
drop policy if exists pawstory_document_guard on public.health_documents;
create policy pawstory_document_guard on public.health_documents as restrictive for all to public
  using(auth.uid() is not null and exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text))
  with check(auth.uid() is not null and exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text)
  and split_part(storage_path,'/',1)=auth.uid()::text and split_part(storage_path,'/',2)=animal_id::text
  and split_part(storage_path,'/',3)<>'' and split_part(storage_path,'/',4)='');
drop policy if exists pawstory_document_owner on public.health_documents;
create policy pawstory_document_owner on public.health_documents for all to authenticated
  using(exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text))
  with check(exists(select 1 from public.animals a where a.id=animal_id and a.user_id::text=auth.uid()::text));
grant select,insert,delete on public.health_documents to authenticated;
revoke update on public.health_documents from anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('health-documents','health-documents',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists pawstory_health_files_guard on storage.objects;
create policy pawstory_health_files_guard on storage.objects as restrictive for all to public
 using(bucket_id<>'health-documents' or (
   auth.uid() is not null and split_part(name,'/',1)=auth.uid()::text
   and split_part(name,'/',3)<>'' and split_part(name,'/',4)=''
   and exists(select 1 from public.animals a where a.id::text=split_part(storage.objects.name,'/',2) and a.user_id::text=auth.uid()::text)))
 with check(bucket_id<>'health-documents' or (
   auth.uid() is not null and split_part(name,'/',1)=auth.uid()::text
   and split_part(name,'/',3)<>'' and split_part(name,'/',4)=''
   and exists(select 1 from public.animals a where a.id::text=split_part(storage.objects.name,'/',2) and a.user_id::text=auth.uid()::text)));
drop policy if exists pawstory_health_files_owner on storage.objects;
create policy pawstory_health_files_owner on storage.objects for all to authenticated
 using(bucket_id='health-documents' and split_part(name,'/',1)=auth.uid()::text)
 with check(bucket_id='health-documents' and split_part(name,'/',1)=auth.uid()::text);

create or replace function public.delete_pawstory_data(p_user_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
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
