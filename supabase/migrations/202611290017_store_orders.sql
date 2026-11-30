begin;

create table public.store_fulfillment (
  product_id uuid primary key references public.external_products(id) on delete cascade,
  kind text not null check (kind in ('download','call','community','webinar','request')),
  schedule timestamptz[] not null default '{}',
  duration_minutes integer not null default 30 check (duration_minutes between 5 and 480),
  capacity integer not null default 1 check (capacity between 1 and 10000),
  delivery_url text check (delivery_url ~ '^https://[^[:space:]]+$' and length(delivery_url) <= 1000),
  check (kind = 'request' or delivery_url is not null),
  check (cardinality(schedule) <= 30 and (kind <> 'webinar' or cardinality(schedule) = 1)
    and (kind <> 'call' or (cardinality(schedule) >= 1 and capacity = 1)))
);

create table public.store_orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_fulfillment(product_id),
  buyer_email text not null check (length(buyer_email) between 3 and 254),
  utr text not null check (utr ~ '^[0-9]{12}$'),
  request text not null default '' check (length(request) <= 1500),
  price_paise integer not null,
  starts_at timestamptz,
  duration_minutes integer,
  kind text not null,
  delivery_url text,
  access_token uuid not null unique default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reply text check (length(reply) <= 2000),
  created_at timestamptz not null default now()
);
create unique index store_order_active_utr on public.store_orders (product_id, utr) where status <> 'rejected';

alter table public.store_fulfillment enable row level security;
alter table public.store_orders enable row level security;
revoke all on public.store_fulfillment, public.store_orders from public, anon, authenticated;
grant select, insert, update on public.store_fulfillment to authenticated;
grant select on public.store_orders to authenticated;

create policy manage_own_fulfillment on public.store_fulfillment for all to authenticated using (
  exists (select 1 from public.external_products p join public.creator_sites s using (username)
    where p.id = product_id and s.owner_id = auth.uid())
) with check (
  exists (select 1 from public.external_products p join public.creator_sites s using (username)
    where p.id = product_id and s.owner_id = auth.uid() and p.checkout_mode = 'upi')
);
create policy read_own_orders on public.store_orders for select to authenticated using (
  exists (select 1 from public.external_products p join public.creator_sites s using (username)
    where p.id = product_id and s.owner_id = auth.uid())
);

create function public.store_listing_kind(handle text, listing text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('kind',f.kind,'schedule',coalesce((
    select jsonb_agg(slot order by slot) from unnest(f.schedule) as times(slot)
    where slot > now() and (
      select count(*) from public.store_orders o where o.product_id = p.id and o.starts_at = slot and o.status <> 'rejected'
    ) < f.capacity
  ),'[]'::jsonb)) from public.store_fulfillment f join public.external_products p on p.id = f.product_id
  join public.published_sites s using (username)
  where p.username = handle and p.slug = listing and p.published and p.checkout_mode = 'upi';
$$;

create function public.submit_store_order(handle text, listing text, email text, reference text,
  buyer_request text, expected_price integer, slot timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  listing_record record;
  receipt_token uuid;
begin
  select p.id,p.price_paise,f.kind,f.schedule,f.duration_minutes,f.capacity,f.delivery_url into listing_record
  from public.external_products p join public.store_fulfillment f on f.product_id = p.id
  join public.published_sites s using (username)
  where p.username = handle and p.slug = listing and p.published and p.checkout_mode = 'upi'
    and p.price_paise = expected_price
  for update of f;
  if not found or (listing_record.kind = 'request' and coalesce(length(trim(buyer_request)),0) = 0) then
    return null;
  end if;
  if listing_record.kind in ('call','webinar') then
    if slot is null or slot <= now() or not (slot = any(listing_record.schedule)) or (
      select count(*) from public.store_orders o where o.product_id = listing_record.id and o.starts_at = slot and o.status <> 'rejected'
    ) >= listing_record.capacity then
      return null;
    end if;
  elsif slot is not null then
    return null;
  end if;
  insert into public.store_orders(product_id,buyer_email,utr,request,price_paise,starts_at,duration_minutes,kind,delivery_url)
  values(listing_record.id,email,reference,buyer_request,listing_record.price_paise,slot,listing_record.duration_minutes,
    listing_record.kind,listing_record.delivery_url)
  on conflict do nothing returning access_token into receipt_token;
  return receipt_token;
end;
$$;

create function public.review_store_order(order_id uuid, decision text, response text) returns boolean
language sql security definer set search_path = '' as $$
  with reviewed as (
    update public.store_orders o set status = decision, reply = nullif(trim(response), '')
    from public.external_products p join public.creator_sites s using (username)
    where o.id = order_id and o.product_id = p.id and s.owner_id = auth.uid()
      and o.status = 'pending' and decision in ('approved','rejected')
      and (decision = 'rejected' or o.kind <> 'request' or length(trim(response)) > 0)
    returning o.id
  ) select exists (select 1 from reviewed);
$$;

create function public.read_store_receipt(receipt uuid)
returns table (name text, status text, delivery_url text, reply text, starts_at timestamptz, duration_minutes integer)
language sql stable security definer set search_path = '' as $$
  select p.name, o.status,
    case when o.status = 'approved' then o.delivery_url end,
    case when o.status = 'approved' then o.reply end, o.starts_at, o.duration_minutes
  from public.store_orders o
  join public.external_products p on p.id = o.product_id
  where o.access_token = receipt;
$$;

revoke all on function public.store_listing_kind(text,text),
  public.submit_store_order(text,text,text,text,text,integer,timestamptz), public.read_store_receipt(uuid),
  public.review_store_order(uuid,text,text) from public;
grant execute on function public.store_listing_kind(text,text), public.submit_store_order(text,text,text,text,text,integer,timestamptz),
  public.read_store_receipt(uuid) to anon, authenticated;
grant execute on function public.review_store_order(uuid,text,text) to authenticated;

commit;
