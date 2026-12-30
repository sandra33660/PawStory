-- Isolated synthetic reconstruction of observed v1 DDL. NO production rows, IDs, URL or secrets.
-- The old deletion routine is intentionally vulnerable for the regression test only.
begin;
create table public.animals(
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade,
 name text not null, species text, breed text, birthdate date, weight numeric, color text,
 photo_url text, vet_name text, vet_phone text, pathologies text,
 created_at timestamp without time zone default now(), nickname text
);
create table public.journal_entries(
 id uuid primary key default gen_random_uuid(), animal_id uuid references public.animals(id) on delete cascade,
 title text not null, content text, emoji text, photo_url text, entry_date date default current_date,
 created_at timestamp without time zone default now()
);
create table public.health_reminders(
 id uuid primary key default gen_random_uuid(), animal_id uuid references public.animals(id) on delete cascade,
 title text not null, type text, due_date date, repeat_every_days integer,
 is_done boolean default false, created_at timestamp without time zone default now(), notification_id text
);
grant select,insert,update,delete on public.animals,public.journal_entries,public.health_reminders to authenticated,anon;
alter table public.animals enable row level security;
alter table public.journal_entries enable row level security;
alter table public.health_reminders enable row level security;
create policy "Users can only see their own animals" on public.animals for all to public using(auth.uid()=user_id);
create policy "Users can only see their own entries" on public.journal_entries for all to public using(animal_id in(select id from public.animals where user_id=auth.uid()));
create policy "Users can only see their own reminders" on public.health_reminders for all to public using(animal_id in(select id from public.animals where user_id=auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit) values('photos','photos',true,5242880);
create policy "Users can delete their photos" on storage.objects for delete to authenticated using(bucket_id='photos' and auth.uid()::text=(storage.foldername(name))[1]);
create policy "Anyone can view photos" on storage.objects for select to public using(bucket_id='photos');
create policy "Users can upload photos" on storage.objects for insert to authenticated with check(bucket_id='photos');
create function public.delete_user_data(user_id_param uuid) returns void language plpgsql security definer as $$
begin
  delete from public.journal_entries where animal_id in(select id from public.animals where user_id=user_id_param);
  delete from public.health_reminders where animal_id in(select id from public.animals where user_id=user_id_param);
  delete from public.animals where user_id=user_id_param;
end;$$;
grant execute on function public.delete_user_data(uuid) to anon,authenticated,public;
commit;
