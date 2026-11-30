begin;

alter table public.store_orders drop constraint store_orders_product_id_fkey,
  add foreign key (product_id) references public.external_products(id);

create or replace function public.submit_store_order_whatsapp(handle text, listing text, buyer_whatsapp text, reference text,
  buyer_request text, expected_price integer, slot timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  listing_record record;
  receipt_token uuid;
begin
  if buyer_whatsapp is null or buyer_whatsapp !~ '^[1-9][0-9]{7,14}$' then
    return null;
  end if;
  select p.id,p.price_paise,coalesce(f.kind,'download') as kind,f.schedule,f.duration_minutes,f.capacity,f.delivery_url into listing_record
  from public.external_products p left join public.store_fulfillment f on f.product_id = p.id
  join public.published_sites s using (username)
  where p.username = handle and p.slug = listing and p.published and p.checkout_mode = 'upi'
    and p.price_paise = expected_price
    and (f.product_id is not null or p.product_type in ('pdf','ebook'))
  for update of p;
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
  insert into public.store_orders(product_id,buyer_whatsapp,utr,request,price_paise,starts_at,duration_minutes,kind,delivery_url)
  values(listing_record.id,buyer_whatsapp,reference,buyer_request,listing_record.price_paise,slot,listing_record.duration_minutes,
    listing_record.kind,listing_record.delivery_url)
  on conflict do nothing returning access_token into receipt_token;
  return receipt_token;
end;
$$;

create or replace function public.review_store_order(order_id uuid, decision text, response text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  creator_handle text;
  payment_reference text;
begin
  select p.username, o.utr into creator_handle, payment_reference
  from public.store_orders o
  join public.external_products p on p.id = o.product_id
  join public.creator_sites s using (username)
  where o.id = order_id and s.owner_id = auth.uid() and o.status = 'pending'
  for update of s;

  if not found or decision is null or decision not in ('approved','rejected') then
    return false;
  end if;

  if decision = 'approved' and exists (
    select 1 from public.store_orders o
    join public.external_products p on p.id = o.product_id
    where p.username = creator_handle and o.utr = payment_reference and o.status = 'approved'
  ) then
    return false;
  end if;

  update public.store_orders o set status = decision,
    reply = case when o.kind = 'request' then nullif(trim(response), '') end,
    delivery_url = case when decision = 'approved' and o.kind = 'download'
      then coalesce(o.delivery_url, fulfillment.delivery_url,
        case when trim(response) ~ '^https://[^[:space:]]+$' and length(trim(response)) <= 1000
          then trim(response) end)
      else o.delivery_url end
  from public.external_products p
  left join public.store_fulfillment fulfillment on fulfillment.product_id = p.id
  where o.id = order_id and o.product_id = p.id and o.status = 'pending'
    and (decision = 'rejected'
      or (o.kind = 'request' and length(trim(response)) > 0)
      or (o.kind = 'download' and (o.delivery_url is not null or fulfillment.delivery_url is not null
        or (trim(response) ~ '^https://[^[:space:]]+$' and length(trim(response)) <= 1000)))
      or o.kind not in ('request','download'));
  return found;
end;
$$;

commit;
