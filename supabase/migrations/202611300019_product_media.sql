begin;

alter table public.external_products add column icon_path text, add column cover_path text;
grant insert(icon_path,cover_path), update(icon_path,cover_path) on public.external_products to authenticated;

create policy upload_pro_product_media on storage.objects for insert to authenticated
with check (
  bucket_id = 'creator-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and (storage.foldername(name))[2] in ('product-icon','product-cover')
  and lower(storage.extension(name)) in ('png','jpg','webp')
  and exists (select 1 from public.creator_pro_access where owner_id = auth.uid())
);

create function public.enforce_product_media() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  creator_id uuid;
  media_kind text;
  media_path text;
begin
  select owner_id into creator_id from public.creator_sites where username = new.username;
  foreach media_kind in array array['icon','cover'] loop
    media_path := case when media_kind = 'icon' then new.icon_path else new.cover_path end;
    if media_path is null then continue; end if;
    if tg_op = 'UPDATE' then
      if media_path is not distinct from (case when media_kind = 'icon' then old.icon_path else old.cover_path end) then
        continue;
      end if;
    end if;
    if not exists (select 1 from public.creator_pro_access where owner_id = creator_id)
      or media_path !~ ('^' || creator_id::text || '/product-' || media_kind || '/[0-9a-f-]{36}\.(png|jpg|webp)$')
      or not exists (select 1 from storage.objects where bucket_id = 'creator-media' and name = media_path) then
      raise exception using errcode = 'LC002', message = 'Pro access and an owned product image are required';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.enforce_product_media() from public;
create trigger enforce_product_media before insert or update of icon_path,cover_path on public.external_products
for each row execute function public.enforce_product_media();

commit;
