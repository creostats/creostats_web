begin;

create table public.media_kit_shares (
  username text primary key references public.creator_sites(username) on delete cascade,
  token uuid not null unique default gen_random_uuid()
);
alter table public.media_kit_shares enable row level security;
revoke all on public.media_kit_shares from public, anon, authenticated;
grant select on public.media_kit_shares to authenticated;
create policy own_media_kit_share on public.media_kit_shares for select to authenticated using (
  exists (select 1 from public.creator_sites s where s.username = media_kit_shares.username and s.owner_id = auth.uid())
);

create function public.set_media_kit_share(enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  handle text;
begin
  select username into strict handle from public.creator_sites where owner_id = auth.uid() for update;
  if enabled then
    insert into public.media_kit_shares(username) values(handle) on conflict (username) do nothing;
  else
    delete from public.media_kit_shares where username = handle;
  end if;
end;
$$;

create function public.read_shared_media_kit(handle text, share_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'name',s.draft->'name','headline',s.draft->'headline','bio',s.draft->'bio',
    'category',s.draft->'category','iconPath',s.draft->'iconPath',
    'theme',s.draft->'theme','discoverable',false,'contact',s.draft->'contact',
    'kit',s.draft->'kit','mediaKitDetails',s.draft->'mediaKitDetails','syncYouTube',s.draft->'syncYouTube',
    'blocks',coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',b->'id','kind',b->'kind','title',b->'title',
        'content',b->'content','hidden',b->'hidden','icon',b->'icon','audienceCount',b->'audienceCount')))
      from jsonb_array_elements(s.draft->'blocks') b
      where b->>'kind' = 'link' and b->'hidden' = 'false'::jsonb
        and b->>'icon' in ('instagram','youtube','shorts','tiktok','facebook')
    ),'[]'::jsonb)
  ))
  from public.creator_sites s join public.media_kit_shares k using (username)
  where s.username = handle and k.token = share_token;
$$;
revoke all on function public.set_media_kit_share(boolean), public.read_shared_media_kit(text,uuid) from public;
grant execute on function public.set_media_kit_share(boolean) to authenticated;
grant execute on function public.read_shared_media_kit(text,uuid) to anon, authenticated;

create function public.strip_public_media_kit() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.content := (new.content - array['mediaKitDetails','syncYouTube','showMediaKit'])
    || '{"kit":""}'::jsonb;
  return new;
end;
$$;
create trigger strip_public_media_kit before insert or update of content on public.published_sites
for each row execute function public.strip_public_media_kit();

alter table public.published_sites disable trigger enforce_creator_media;
alter table public.published_sites disable trigger enforce_creator_pro_design;
update public.published_sites set content = content
where content ?| array['mediaKitDetails','syncYouTube','showMediaKit'] or content->>'kit' <> '';
alter table public.published_sites enable trigger enforce_creator_media;
alter table public.published_sites enable trigger enforce_creator_pro_design;

commit;
