begin;

create table public.creator_pro_access (
  owner_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.creator_pro_access enable row level security;
revoke all on public.creator_pro_access from anon, authenticated;
grant select on public.creator_pro_access to authenticated;
create policy read_own_pro_access on public.creator_pro_access for select to authenticated
using (owner_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('creator-media', 'creator-media', true, 921600, array['image/png','image/jpeg','image/webp']);

create policy upload_creator_media on storage.objects for insert to authenticated
with check (
  bucket_id = 'creator-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and (
    (storage.foldername(name))[2] = 'icon'
    or ((storage.foldername(name))[2] = 'banner' and exists (
      select 1 from public.creator_pro_access where owner_id = auth.uid()
    ))
  )
);

create function public.enforce_creator_media() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  creator_id uuid;
  media_kind text;
  media_path text;
begin
  select owner_id into creator_id from public.creator_sites where username = new.username;
  foreach media_kind in array array['icon','banner'] loop
    media_path := new.content->>(media_kind || 'Path');
    if media_path is null then continue; end if;
    if media_path !~ ('^' || creator_id::text || '/' || media_kind || '/[0-9a-f-]{36}\.(png|jpg|webp)$')
      or not exists (select 1 from storage.objects where bucket_id = 'creator-media' and name = media_path) then
      raise exception 'Invalid profile image';
    end if;
    if media_kind = 'banner' and not exists (
      select 1 from public.creator_pro_access where owner_id = creator_id
    ) then
      raise exception 'Pro access is required to publish a banner';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.enforce_creator_media() from public;
create trigger enforce_creator_media before insert or update of content on public.published_sites
for each row execute function public.enforce_creator_media();

commit;
