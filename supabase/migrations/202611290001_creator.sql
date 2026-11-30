begin;

create table public.creator_sites (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (
    username ~ '^[a-z][a-z0-9-]{2,29}$' and
    username not in ('admin','api','auth','dashboard','discover','login','support','terms','privacy','pricing','legal','robots','sitemap')
  ),
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and pg_column_size(draft) < 65536)
);

create table public.published_sites (
  username text primary key references public.creator_sites(username) on delete cascade,
  content jsonb not null,
  discoverable boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.site_events (
  id bigint generated always as identity primary key,
  username text not null references public.creator_sites(username) on delete cascade,
  event_type text not null check (event_type in ('visit','click')),
  slug text,
  occurred_at timestamptz not null default now()
);
create index on public.site_events (username, occurred_at desc);

alter table public.creator_sites enable row level security;
alter table public.published_sites enable row level security;
alter table public.site_events enable row level security;
revoke all on public.creator_sites, public.published_sites, public.site_events from anon, authenticated;
grant select, insert, update(draft) on public.creator_sites to authenticated;
grant select on public.published_sites to anon, authenticated;
grant select on public.site_events to authenticated;
create policy own_site on public.creator_sites for select to authenticated using (owner_id = auth.uid());
create policy create_site on public.creator_sites for insert to authenticated with check (owner_id = auth.uid());
create policy update_site on public.creator_sites for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy public_sites on public.published_sites for select using (true);
create policy own_events on public.site_events for select to authenticated using (
  exists (select 1 from public.creator_sites s where s.username = site_events.username and s.owner_id = auth.uid())
);

create function public.publish_site(payload jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare site_name text;
declare public_content jsonb;
begin
  if jsonb_typeof(payload->'blocks') is distinct from 'array' or jsonb_array_length(payload->'blocks') > 120 then
    raise exception 'Invalid website blocks';
  end if;

  update public.creator_sites set draft = payload where owner_id = auth.uid()
  returning username into strict site_name;

  public_content := jsonb_set(payload, '{blocks}', coalesce((
    select jsonb_agg(item.block order by item.ordinality)
    from jsonb_array_elements(payload->'blocks') with ordinality as item(block, ordinality)
    where item.block->'hidden' = 'false'::jsonb
  ), '[]'::jsonb));

  insert into public.published_sites(username, content, discoverable)
  values (site_name, public_content, coalesce(payload->'discoverable' = 'true'::jsonb, false))
  on conflict (username) do update set content = excluded.content,
    discoverable = excluded.discoverable, updated_at = now();
end;
$$;
revoke all on function public.publish_site(jsonb) from public;
grant execute on function public.publish_site(jsonb) to authenticated;

create function public.record_site_event(site_name text, link_slug text default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.site_events(username, event_type, slug)
  select s.username, case when link_slug is null then 'visit' else 'click' end, link_slug
  from public.published_sites s
  where s.username = site_name and (link_slug is null or exists (
    select 1 from jsonb_array_elements(s.content->'blocks') as item(block)
    where item.block->>'kind' = 'link'
      and coalesce(nullif(item.block->>'slug',''), item.block->>'id') = link_slug
  ));
$$;
revoke all on function public.record_site_event(text,text) from public;
grant execute on function public.record_site_event(text,text) to anon, authenticated;
commit;
