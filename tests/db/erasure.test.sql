-- Test a pending erasure and expired-account fence without live accounts.
insert into auth.users(id) values('26000000-0000-0000-0000-000000000001'),('26000000-0000-0000-0000-000000000002');
insert into public.animals(id,user_id,name,weight) values
 ('16000000-0000-0000-0000-000000000001','26000000-0000-0000-0000-000000000001','A fictif',5),
 ('16000000-0000-0000-0000-000000000002','26000000-0000-0000-0000-000000000002','B fictif',5);
insert into public.health_reminders(id,animal_id,title,due_date) values
 ('36000000-0000-0000-0000-000000000001','16000000-0000-0000-0000-000000000001','Soin fictif','2035-01-01');
set role authenticated;
set request.jwt.claim.sub='26000000-0000-0000-0000-000000000001';
do $$begin
 if not public.pawstory_active_account() then raise exception 'active account blocked';end if;
 if has_function_privilege(current_user,'public.begin_pawstory_deletion(uuid)','EXECUTE') then raise exception 'erasure fence exposed';end if;
 begin
   insert into storage.objects(bucket_id,name) values('photos','26000000-0000-0000-0000-000000000001/deep/nested/a.png');
   raise exception 'new nested photo path accepted';exception when insufficient_privilege then null;
 end;
end$$;
reset role;
set role service_role;
select public.begin_pawstory_deletion('26000000-0000-0000-0000-000000000001');
-- Repeated initiation is intentionally idempotent.
select public.begin_pawstory_deletion('26000000-0000-0000-0000-000000000001');
reset role;
set role authenticated;
set request.jwt.claim.sub='26000000-0000-0000-0000-000000000001';
do $$begin
 if public.pawstory_active_account() or exists(select from public.animals) then raise exception 'erasure not fenced';end if;
 begin
   insert into public.pet_places(user_id,name,locality,category) values('26000000-0000-0000-0000-000000000001','New','Zone','park');
   raise exception 'pending account place insert accepted';exception when insufficient_privilege then null;
 end;
 begin
   insert into storage.objects(bucket_id,name) values('photos','26000000-0000-0000-0000-000000000001/new.png');
   raise exception 'pending account photo accepted';exception when insufficient_privilege then null;
 end;
 begin
   perform public.record_animal_weight('16000000-0000-0000-0000-000000000001',6);
   raise exception 'pending weight RPC accepted';exception when raise_exception then if sqlerrm='pending weight RPC accepted' then raise;end if;
 end;
 begin
   perform public.complete_health_reminder('36000000-0000-0000-0000-000000000001','2035-01-01',null);
   raise exception 'pending reminder RPC accepted';exception when raise_exception then if sqlerrm='pending reminder RPC accepted' then raise;end if;
 end;
end$$;
reset role;
set role service_role;
select public.delete_pawstory_data('26000000-0000-0000-0000-000000000001');
reset role;
delete from auth.users where id='26000000-0000-0000-0000-000000000001';
do $$begin
 if exists(select from pawstory_private.deleting_accounts where user_id='26000000-0000-0000-0000-000000000001') then raise exception 'deletion marker leaked';end if;
end$$;
set role authenticated;
set request.jwt.claim.sub='26000000-0000-0000-0000-000000000001';
do $$begin
 if public.pawstory_active_account() then raise exception 'deleted account accepted';end if;
 begin
   insert into storage.objects(bucket_id,name) values('photos','26000000-0000-0000-0000-000000000001/stale.png');
   raise exception 'deleted account photo accepted';exception when insufficient_privilege then null;
 end;
end$$;
set request.jwt.claim.sub='26000000-0000-0000-0000-000000000002';
do $$begin
 if not public.pawstory_active_account() or (select count(*) from public.animals)<>1 then raise exception 'other owner damaged';end if;
end$$;
reset role;
select 'Synthetic account erasure fence and stale-token tests passed' as result;
