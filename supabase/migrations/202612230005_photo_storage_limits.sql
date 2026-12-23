-- Review on staging first. No object is deleted or reclassified.
begin;
update storage.buckets set public=false,file_size_limit=10485760,
 allowed_mime_types=array['image/jpeg','image/png','image/webp','image/heic','image/heif']
where id='photos';
commit;
