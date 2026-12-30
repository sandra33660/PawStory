-- New fictitious accounts distinct from the Base/Phase 2 fixtures.
insert into animals(id,user_id,name) values
 ('11000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000001','Animal X'),
 ('11000000-0000-0000-0000-000000000002','21000000-0000-0000-0000-000000000002','Animal Y');
insert into pet_places(id,user_id,name,locality,category) values
 ('31000000-0000-0000-0000-000000000002','21000000-0000-0000-0000-000000000002','Lieu privé Y','Zone fictive','park');
insert into journal_entries(animal_id,title,entry_date,latitude,longitude) values
 ('11000000-0000-0000-0000-000000000002','Souvenir Y','2020-01-01',18,12);
set role authenticated;
set request.jwt.claim.sub='21000000-0000-0000-0000-000000000001';
do $$begin
 if exists(select from pet_places) then raise exception 'private places leak';end if;
 if exists(select from journal_entries where title='Souvenir Y') then raise exception 'private coordinates leak';end if;
 begin
   insert into pet_places(user_id,name,locality,category) values('21000000-0000-0000-0000-000000000002','Cross','Zone fictive','park');
   raise exception 'cross-owner place insert permitted';
 exception when insufficient_privilege then null;
 end;
 begin
   insert into pet_places(user_id,name,category,latitude,longitude) values('21000000-0000-0000-0000-000000000001','Invalid coordinate','park',91,3);
   raise exception 'invalid coordinates accepted';
 exception when check_violation then null;
 end;
 begin
   insert into pet_places(user_id,name,locality,category,acceptance) values('21000000-0000-0000-0000-000000000001','Invalid verification','Zone','park','allowed');
   raise exception 'verification without date/method accepted';
 exception when check_violation then null;
 end;
 begin
   insert into journal_entries(animal_id,title,entry_date,latitude) values('11000000-0000-0000-0000-000000000001','Invalid pin','2020-01-01',28);
   raise exception 'incomplete journal point accepted';
 exception when check_violation then null;
 end;
 begin
   insert into journal_entries(animal_id,title,entry_date,latitude,longitude) values('11000000-0000-0000-0000-000000000002','Cross','2020-01-01',28,3);
   raise exception 'cross animal journey permitted';
 exception when insufficient_privilege then null;
 end;
end$$;
insert into pet_places(id,user_id,name,locality,category,acceptance,verified_on,method,notes,latitude,longitude)
 values('31000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000001','Lieu privé X','Zone fictive','beach','conditional','2020-01-01','Sur place','Note fictive',28,3);
insert into journal_entries(animal_id,title,entry_date,latitude,longitude) values('11000000-0000-0000-0000-000000000001','Souvenir X','2020-01-01',28,3);
update pet_places set favorite=false where name='Lieu privé X';
do $$begin
 if not exists(select from pet_places where not favorite) then raise exception 'owner favorite update denied';end if;
 update pet_places set favorite=false where id='31000000-0000-0000-0000-000000000002';
 if found then raise exception 'cross account update';end if;
 delete from pet_places where id='31000000-0000-0000-0000-000000000002';
 if found then raise exception 'cross account delete';end if;
 begin
   update pet_places set user_id='21000000-0000-0000-0000-000000000002' where name='Lieu privé X';
   raise exception 'owner transfer permitted';
 exception when insufficient_privilege then null;
 end;
end$$;
reset role;
set role authenticated;
set request.jwt.claim.sub='21000000-0000-0000-0000-000000000002';
do $$begin
 if (select count(*) from pet_places)<>1 or not exists(select from pet_places where favorite) then raise exception 'other owner state damaged';end if;
 if exists(select from journal_entries where title='Souvenir X') then raise exception 'other owner map data leaked';end if;
end$$;
reset role;
set role anon;
set request.jwt.claim.sub='';
do $$begin
 if has_table_privilege(current_user,'public.pet_places','select') then raise exception 'anon grant';end if;
 if exists(select from journal_entries where title like 'Souvenir %') then raise exception 'anonymous journal coordinates';end if;
end$$;
reset role;
set role service_role;
select public.delete_pawstory_data('21000000-0000-0000-0000-000000000001');
reset role;
do $$begin
 if exists(select from pet_places where user_id='21000000-0000-0000-0000-000000000001') or exists(select from journal_entries where title='Souvenir X') then raise exception 'account deletion left place/journal point';end if;
 if not exists(select from pet_places where user_id='21000000-0000-0000-0000-000000000002') or not exists(select from journal_entries where title='Souvenir Y') then raise exception 'account deletion damaged other user';end if;
end$$;
select 'Synthetic private places and journal coordinates tests passed' as result;
