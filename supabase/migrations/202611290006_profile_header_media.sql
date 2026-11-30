begin;

update storage.buckets set
  file_size_limit = 3145728,
  allowed_mime_types = array['image/png','image/jpeg','image/webp','video/mp4','video/webm']
where id = 'creator-media';

drop policy upload_creator_media on storage.objects;
create policy upload_creator_media on storage.objects for insert to authenticated
with check (
  bucket_id = 'creator-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and (
    name ~ '^[0-9a-f-]{36}/icon/[0-9a-f-]{36}\.(png|jpg|webp)$'
    or (
      (name ~ '^[0-9a-f-]{36}/banner/[0-9a-f-]{36}\.(png|jpg|webp)$'
       or name ~ '^[0-9a-f-]{36}/header/[0-9a-f-]{36}\.(png|jpg|webp|mp4|webm)$')
      and exists (select 1 from public.creator_pro_access where owner_id = auth.uid())
    )
  )
);
create or replace function public.enforce_creator_media() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  creator_id uuid;
  media_kind text;
  media_path text;
begin
  select owner_id into creator_id from public.creator_sites where username = new.username;
  foreach media_kind in array array['icon','banner','header'] loop
    media_path := new.content->>(media_kind || 'Path');
    if media_path is null then continue; end if;
    if media_path !~ ('^' || creator_id::text || '/' || media_kind || '/[0-9a-f-]{36}\.' || case when media_kind = 'header' then '(png|jpg|webp|mp4|webm)$' else '(png|jpg|webp)$' end)
      or not exists (select 1 from storage.objects where bucket_id = 'creator-media' and name = media_path) then
      raise exception 'Invalid profile image';
    end if;
    if media_kind in ('banner','header') and not exists (
      select 1 from public.creator_pro_access where owner_id = creator_id
    ) then
      raise exception 'Pro access is required to publish banner or header media';
    end if;
  end loop;
  return new;
end;
$$;

commit;
