-- Phase 4: add animal boarding/garde category; preserve existing 'hotel' entries.
-- Review and apply only on staging before any coordinated release.
begin;
alter table public.pet_places drop constraint if exists pet_places_category_check;
alter table public.pet_places drop constraint if exists pawstory_pet_places_category;
alter table public.pet_places add constraint pawstory_pet_places_category check(
 category in('park','beach','hotel','boarding','restaurant','rental','other')
);
-- No UPDATE or reclassification: existing favorites, IDs, notes, verification
-- and owner isolation are unchanged. Owners may reclassify their own entries.
commit;
