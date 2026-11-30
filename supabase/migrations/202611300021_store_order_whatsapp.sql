begin;

alter table public.store_orders
  alter column buyer_email drop not null,
  add column buyer_whatsapp text check (buyer_whatsapp ~ '^[1-9][0-9]{7,14}$'),
  add constraint store_order_contact_required check (buyer_email is not null or buyer_whatsapp is not null);

create function public.submit_store_order_whatsapp(handle text, listing text, buyer_whatsapp text, reference text,
  buyer_request text, expected_price integer, slot timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  listing_record record;
  receipt_token uuid;
begin
  if buyer_whatsapp is null or buyer_whatsapp !~ '^[1-9][0-9]{7,14}$' then
    return null;
  end if;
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
  insert into public.store_orders(product_id,buyer_whatsapp,utr,request,price_paise,starts_at,duration_minutes,kind,delivery_url)
  values(listing_record.id,buyer_whatsapp,reference,buyer_request,listing_record.price_paise,slot,listing_record.duration_minutes,
    listing_record.kind,listing_record.delivery_url)
  on conflict do nothing returning access_token into receipt_token;
  return receipt_token;
end;
$$;

revoke all on function public.submit_store_order_whatsapp(text,text,text,text,text,integer,timestamptz) from public;
grant execute on function public.submit_store_order_whatsapp(text,text,text,text,text,integer,timestamptz) to anon, authenticated;
revoke execute on function public.submit_store_order(text,text,text,text,text,integer,timestamptz) from anon, authenticated;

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

  update public.store_orders o set status = decision, reply = nullif(trim(response), '')
  where o.id = order_id and o.status = 'pending'
    and (decision = 'rejected' or o.kind <> 'request' or length(trim(response)) > 0);
  return found;
end;
$$;

commit;
