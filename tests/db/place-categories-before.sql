-- Synthetic hotel favorite specifically seeded before additive migration.
insert into pet_places(id,user_id,name,locality,category,acceptance,verified_on,method,notes,favorite)
values('44000000-0000-0000-0000-000000000001','45000000-0000-0000-0000-000000000001','Hôtel historique fictif','Zone fictive','hotel','conditional','2025-01-01','Sur place','Note fictive préservée',true);
