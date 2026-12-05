begin;

alter table public.external_products
  add column seller_policy_accepted_at timestamptz,
  add column blocked_at timestamptz;
grant insert(seller_policy_accepted_at), update(seller_policy_accepted_at)
  on public.external_products to authenticated;

create function public.guard_store_listing_policy() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.published and new.blocked_at is not null then
    raise exception 'This product was blocked by moderation' using errcode = 'LC020';
  end if;
  if (tg_op = 'INSERT' or (new.published and not old.published))
    and new.seller_policy_accepted_at is null then
    raise exception 'Accept the store listing policies' using errcode = 'LC021';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_store_listing_policy() from public;
create trigger guard_store_listing_policy before insert or update on public.external_products
for each row execute function public.guard_store_listing_policy();

create table public.product_fraud_reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.external_products(id) on delete set null,
  handle text not null,
  slug text not null,
  product_name text not null,
  details text not null check (char_length(details) between 10 and 1000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.product_fraud_reports enable row level security;
revoke all on public.product_fraud_reports from public, anon, authenticated;
grant select on public.product_fraud_reports to service_role;
create index product_fraud_reports_recent on public.product_fraud_reports(product_id,created_at desc);

create function public.report_store_product(site_handle text, listing text, report_details text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare product public.external_products%rowtype;
begin
  if report_details is null or char_length(trim(report_details)) not between 10 and 1000 then return false; end if;
  select p.* into product from public.external_products p
  join public.published_sites s on s.username=p.username
  where p.username=site_handle and p.slug=listing and p.published for update of p;
  if not found then return false; end if;
  if exists (select 1 from public.product_fraud_reports
      where product_id=product.id and details=trim(report_details) and created_at > now() - interval '1 day') then
    return true;
  end if;
  if (select count(*) from public.product_fraud_reports where product_id=product.id
      and created_at > now() - interval '1 hour') >= 30 then return false; end if;
  insert into public.product_fraud_reports(product_id,handle,slug,product_name,details)
    values (product.id,product.username,product.slug,product.name,trim(report_details));
  return true;
end;
$$;
revoke all on function public.report_store_product(text,text,text) from public;
grant execute on function public.report_store_product(text,text,text) to anon, authenticated;

create function public.review_store_product_report(report_id uuid, block_product boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare listing_id uuid;
begin
  update public.product_fraud_reports set reviewed_at=now()
    where id=report_id and reviewed_at is null returning product_id into listing_id;
  if not found then return false; end if;
  if block_product and listing_id is not null then
    update public.external_products set published=false, blocked_at=coalesce(blocked_at,now()) where id=listing_id;
  end if;
  return true;
end;
$$;
revoke all on function public.review_store_product_report(uuid,boolean) from public, anon, authenticated;
grant execute on function public.review_store_product_report(uuid,boolean) to service_role;

commit;
