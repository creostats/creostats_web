begin;

create table public.external_products (
  id uuid primary key default gen_random_uuid(),
  username text not null references public.creator_sites(username) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  name text not null check (char_length(name) between 1 and 100),
  description text not null check (char_length(description) <= 2000),
  checkout_url text not null check (
    char_length(checkout_url) <= 500 and
    checkout_url ~ '^https://(buy\.stripe\.com|rzp\.io|paypal\.me|[a-z0-9-]+\.gumroad\.com)/'
  ),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (username, slug)
);

alter table public.external_products enable row level security;
revoke all on public.external_products from anon, authenticated;
grant select on public.external_products to anon, authenticated;
grant insert(username,slug,name,description,checkout_url,published),update(name,description,checkout_url,published),delete on public.external_products to authenticated;

create policy public_external_products on public.external_products for select using (
  published and exists (select 1 from public.published_sites s where s.username = external_products.username)
);
create policy own_external_products on public.external_products for all to authenticated
using (exists (select 1 from public.creator_sites s where s.username = external_products.username and s.owner_id = auth.uid()))
with check (exists (select 1 from public.creator_sites s where s.username = external_products.username and s.owner_id = auth.uid()));

create function public.enforce_product_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.creator_sites where username = new.username for update;
  if (select count(*) from public.external_products where username = new.username) >= 5 then
    raise exception 'The free plan allows five products' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_product_limit() from public;
create trigger enforce_product_limit before insert on public.external_products
for each row execute function public.enforce_product_limit();

alter table public.site_events drop constraint site_events_event_type_check;
alter table public.site_events add constraint site_events_event_type_check
  check (event_type in ('visit','click','product_view','checkout_click'));

create function public.record_external_product_event(site_name text, product_slug text, event_kind text) returns void
language sql security definer set search_path = '' as $$
  insert into public.site_events(username, event_type, slug)
  select p.username, event_kind, p.slug
  from public.external_products p
  join public.published_sites s on s.username = p.username
  where p.username = site_name and p.slug = product_slug and p.published
    and event_kind in ('product_view','checkout_click');
$$;
revoke all on function public.record_external_product_event(text,text,text) from public;
grant execute on function public.record_external_product_event(text,text,text) to anon, authenticated;
commit;
