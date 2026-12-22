-- All UUIDs and files below are fictitious.
insert into animals(id,user_id,name,weight) values
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Animal A',5),
 ('10000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','Animal B',6);
insert into health_reminders(id,animal_id,title,type,due_date) values
 ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Soin A','Autre','2035-01-01'),
 ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','Soin B','Autre','2035-01-01');
insert into health_documents(animal_id,title,kind,storage_path,file_name,mime_type,byte_size) values
 ('10000000-0000-0000-0000-000000000002','Document B','Ordonnance','20000000-0000-0000-0000-000000000002/10000000-0000-0000-0000-000000000002/b.pdf','b.pdf','application/pdf',345);
insert into storage.objects(bucket_id,name) values
 ('health-documents','20000000-0000-0000-0000-000000000002/10000000-0000-0000-0000-000000000002/b.pdf');
do $$begin
 if exists(select from storage.buckets where id='photos' and public) or not exists(select from storage.buckets where id='health-documents' and not public and file_size_limit=10485760) then raise exception 'bucket configuration';end if;
end$$;

set role authenticated;
set request.jwt.claim.sub='20000000-0000-0000-0000-000000000001';
do $$begin
 if (select count(*) from animals)<>1 then raise exception 'animal isolation';end if;
 if exists(select from health_documents) then raise exception 'document isolation';end if;
 if exists(select from storage.objects where bucket_id='health-documents') then raise exception 'object isolation';end if;
 begin
   insert into health_documents(animal_id,title,kind,storage_path,file_name,mime_type,byte_size)
   values('10000000-0000-0000-0000-000000000002','Cross','Autre','20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/x.pdf','x.pdf','application/pdf',2);
   raise exception 'Cross-account insert permitted';exception when insufficient_privilege then null;
 end;
 begin
   insert into health_documents(animal_id,title,kind,storage_path,file_name,mime_type,byte_size)
   values('10000000-0000-0000-0000-000000000001','Mismatch','Autre','20000000-0000-0000-0000-000000000002/10000000-0000-0000-0000-000000000001/x.pdf','x.pdf','application/pdf',2);
   raise exception 'Metadata path mismatch permitted';exception when insufficient_privilege then null;
 end;
 begin
   insert into storage.objects(bucket_id,name) values('health-documents','20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000002/x.pdf');
   raise exception 'Cross-animal upload permitted';exception when insufficient_privilege then null;
 end;
 begin
   insert into storage.objects(bucket_id,name) values('health-documents','20000000-0000-0000-0000-000000000002/10000000-0000-0000-0000-000000000002/x.pdf');
   raise exception 'Cross-account upload permitted';exception when insufficient_privilege then null;
 end;
 if has_function_privilege(current_user,'public.delete_pawstory_data(uuid)','execute') then raise exception 'service deletion improperly granted';end if;
end$$;
insert into health_documents(animal_id,title,kind,storage_path,file_name,mime_type,byte_size)
 values('10000000-0000-0000-0000-000000000001','Document A','Ordonnance','20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001/a.pdf','a.pdf','application/pdf',123);
insert into storage.objects(bucket_id,name) values('health-documents','20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001/a.pdf');
update animals set archived_at=now(),archive_mode='memorial',care_paused=true,hide_memories=true where id='10000000-0000-0000-0000-000000000001';
do $$begin
 if not exists(select from health_documents where title='Document A') then raise exception 'archive loses documents';end if;
 if not exists(select from health_reminders where title='Soin A') then raise exception 'archive loses reminder history';end if;
 begin
   insert into health_reminders(animal_id,title,type) values('10000000-0000-0000-0000-000000000001','New','Autre');
   raise exception 'archived reminder insert permitted';exception when insufficient_privilege then null;
 end;
 begin
   perform complete_health_reminder('30000000-0000-0000-0000-000000000001','2035-01-01',null);
   raise exception 'archived completion permitted';
 exception when raise_exception then
   if sqlerrm='archived completion permitted' then raise;end if;
 end;
 update health_reminders set title='Edited' where id='30000000-0000-0000-0000-000000000001';
 if found then raise exception 'archived reminder update permitted';end if;
 delete from health_documents where title='Document B';
 if found then raise exception 'cross-account metadata delete permitted';end if;
 delete from storage.objects where bucket_id='health-documents' and name like '%/b.pdf';
 if found then raise exception 'cross-account object delete permitted';end if;
end$$;
update animals set archived_at=null,archive_mode=null where id='10000000-0000-0000-0000-000000000001';
do $$begin
 if not exists(select from animals where care_paused and hide_memories) then raise exception 'unexpected restoration of preferences';end if;
end$$;
update animals set care_paused=false where id='10000000-0000-0000-0000-000000000001';
select complete_health_reminder('30000000-0000-0000-0000-000000000001','2035-01-01',null);
do $$begin
 if not exists(select from health_reminders where is_done) or (select count(*) from health_events)<>1 then raise exception 'resume completion';end if;
end$$;
delete from storage.objects where bucket_id='health-documents' and name like '%/a.pdf';
delete from health_documents where title='Document A';
do $$begin
 if exists(select from health_documents) then raise exception 'own metadata deletion failed';end if;
end$$;
reset role;
set role authenticated;
set request.jwt.claim.sub='20000000-0000-0000-0000-000000000002';
do $$begin
 if (select count(*) from health_documents)<>1 or (select count(*) from storage.objects where bucket_id='health-documents')<>1 then raise exception 'other owner damaged';end if;
end$$;
reset role;
set role anon;
set request.jwt.claim.sub='';
do $$begin
 if exists(select from storage.objects where bucket_id='health-documents') then raise exception 'anonymous health object read';end if;
end$$;
reset role;
-- The account-deletion RPC is service-only; verify its cascade against synthetic metadata.
-- The Edge Function deletes physical objects via the Storage service first; SQL does not emulate those files.
set role service_role;
select public.delete_pawstory_data('20000000-0000-0000-0000-000000000002');
reset role;
do $$begin
 if exists(select from animals where user_id='20000000-0000-0000-0000-000000000002') or exists(select from health_documents) then raise exception 'account deletion left metadata';end if;
 if not exists(select from animals where user_id='20000000-0000-0000-0000-000000000001') then raise exception 'account deletion removed another owner';end if;
end$$;
select 'Synthetic RLS, Storage metadata and archive tests passed' as result;
