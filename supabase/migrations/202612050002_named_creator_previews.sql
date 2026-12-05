begin;
alter table public.creator_previews add column username text unique;

create function public.read_named_creator_preview(handle text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select profile from public.creator_previews p where p.username = handle
    and not exists (select 1 from public.creator_sites s where s.username = handle);
$$;
revoke all on function public.read_named_creator_preview(text) from public;
grant execute on function public.read_named_creator_preview(text) to anon, authenticated;

create function public.save_named_creator_preview(preview_token text, handle text, preview_profile jsonb) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if handle is null or handle !~ '^[a-z][a-z0-9-]{2,29}$'
    or handle in ('admin','api','auth','dashboard','discover','login','support','terms','privacy','pricing','legal','robots','sitemap','example','partners','payments','store-receipt','creostats')
    or exists (select 1 from public.creator_sites where username = handle) then
    return null;
  end if;
  insert into public.creator_previews(token,username,profile) values (preview_token,handle,preview_profile)
  on conflict (token) do update set username=excluded.username, profile=excluded.profile;
  return handle;
exception when unique_violation then
  return null;
end;
$$;
revoke all on function public.save_named_creator_preview(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.save_named_creator_preview(text,text,jsonb) to service_role;
commit;
