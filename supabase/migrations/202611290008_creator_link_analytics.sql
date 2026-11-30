begin;

create index site_events_link_clicks on public.site_events (username, slug)
where event_type = 'click';

create function public.creator_link_click_counts()
returns table (slug text, clicks bigint)
language sql stable security invoker set search_path = '' as $$
  select events.slug, count(*)
  from public.site_events as events
  join public.creator_sites as sites on sites.username = events.username
  where sites.owner_id = auth.uid() and events.event_type = 'click' and events.slug is not null
  group by events.slug;
$$;

revoke all on function public.creator_link_click_counts() from public;
grant execute on function public.creator_link_click_counts() to authenticated;

commit;
