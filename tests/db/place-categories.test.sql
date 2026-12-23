-- Verify that migration preserves historical data and still enforces RLS.
set role authenticated;
set request.jwt.claim.sub='45000000-0000-0000-0000-000000000001';
do $$begin
 if not exists(select from pet_places where id='44000000-0000-0000-0000-000000000001' and category='hotel' and favorite and notes='Note fictive préservée' and verified_on='2025-01-01' and method='Sur place') then raise exception 'historic hotel changed';end if;
 update pet_places set category='boarding' where id='44000000-0000-0000-0000-000000000001';
 if not exists(select from pet_places where id='44000000-0000-0000-0000-000000000001' and category='boarding' and favorite and notes='Note fictive préservée') then raise exception 'owner reclassification or preservation failed';end if;
 insert into pet_places(user_id,name,locality,category) values('45000000-0000-0000-0000-000000000001','Pension fictive','Zone fictive','boarding');
 begin
   insert into pet_places(user_id,name,locality,category) values('45000000-0000-0000-0000-000000000001','Invalid','Zone','invalid');
   raise exception 'invalid category permitted';
 exception when check_violation then null;end;
 begin
   insert into pet_places(user_id,name,locality,category) values('45000000-0000-0000-0000-000000000002','Cross','Zone','boarding');
   raise exception 'cross-owner boarding insert permitted';
 exception when insufficient_privilege then null;end;
end$$;
reset role;
set role authenticated;
set request.jwt.claim.sub='45000000-0000-0000-0000-000000000002';
do $$begin
 if exists(select from pet_places where category='boarding') then raise exception 'boarding place leaked to other owner';end if;
 update pet_places set category='hotel' where id='44000000-0000-0000-0000-000000000001';
 if found then raise exception 'cross-owner reclassification permitted';end if;
end$$;
reset role;
select 'Synthetic hotel/boarding migration preservation and RLS passed' as result;
