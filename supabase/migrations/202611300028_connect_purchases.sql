begin;

create function public.sponsor_connect_cost(budget_inr integer) returns integer
language sql immutable set search_path = '' as $$
  select case
    when budget_inr > 100000 then 15
    when budget_inr >= 50000 then 10
    when budget_inr >= 25000 then 8
    when budget_inr >= 10000 then 6
    when budget_inr >= 5000 then 4
    else 2
  end;
$$;

alter table public.sponsor_opportunities
  add column connect_cost integer generated always as (public.sponsor_connect_cost(budget_per_creator_inr)) stored;

alter table public.creator_connects
  add column purchased integer not null default 0 check (purchased >= 0);

create function public.creator_connect_wallet()
returns table(monthly integer, purchased integer)
language sql stable security invoker set search_path = '' as $$
  select public.current_creator_connects(),
    coalesce((select c.purchased from public.creator_connects c where c.owner_id = auth.uid()),0);
$$;
revoke all on function public.creator_connect_wallet() from public,anon,authenticated;
grant execute on function public.creator_connect_wallet() to authenticated;

create or replace function public.apply_to_sponsor(opportunity uuid, pitch text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
  handle text;
  cost integer;
  current_month date := date_trunc('month', timezone('Asia/Kolkata', now()))::date;
begin
  select username into handle from public.creator_sites where owner_id = account;
  if handle is null then raise exception using errcode='LC010', message='Create a creator site first'; end if;

  select connect_cost into cost from public.sponsor_opportunities
  where id = opportunity and open and sponsor_id <> account for share;
  if not found then raise exception using errcode='LC011', message='Campaign is unavailable'; end if;

  insert into public.sponsor_applications(opportunity_id,creator_id,creator_username,proposal)
  values (opportunity,account,handle,trim(pitch))
  on conflict do nothing;
  if not found then raise exception using errcode='LC012', message='Already applied'; end if;

  insert into public.creator_connects(owner_id) values(account) on conflict do nothing;
  update public.creator_connects
  set remaining = greatest(0,(case when month_start = current_month then remaining else 10 end) - cost),
      purchased = purchased - greatest(0,cost - (case when month_start = current_month then remaining else 10 end)),
      month_start = current_month
  where owner_id = account
    and (case when month_start = current_month then remaining else 10 end) + purchased::bigint >= cost;
  if not found then raise exception using errcode='LC013', message='Not enough Connects'; end if;
end;
$$;

create table public.creator_connect_purchase_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pack_count integer not null check (pack_count between 1 and 100),
  amount_paise integer generated always as (pack_count * 1000) stored,
  utr text not null check (utr ~ '^[0-9]{12}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index connect_purchase_active_reference
  on public.creator_connect_purchase_requests (owner_id,utr) where status <> 'rejected';

alter table public.creator_connect_purchase_requests enable row level security;
revoke all on public.creator_connect_purchase_requests from public,anon,authenticated;
grant select,insert(pack_count,utr) on public.creator_connect_purchase_requests to authenticated;
grant select on public.creator_connect_purchase_requests to service_role;
create policy read_own_connect_purchase on public.creator_connect_purchase_requests for select to authenticated
  using (owner_id = auth.uid());
create policy submit_own_connect_purchase on public.creator_connect_purchase_requests for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending');

create table public.platform_verified_upi_references (utr text primary key);
alter table public.platform_verified_upi_references enable row level security;
revoke all on public.platform_verified_upi_references from public,anon,authenticated;
insert into public.platform_verified_upi_references(utr)
  select utr from public.creator_pro_requests where status = 'approved';

create function public.reserve_platform_upi_reference() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then
    insert into public.platform_verified_upi_references(utr) values (new.utr);
  end if;
  return new;
end;
$$;
revoke all on function public.reserve_platform_upi_reference() from public,anon,authenticated;
create trigger reserve_pro_upi_reference before update of status on public.creator_pro_requests
for each row execute function public.reserve_platform_upi_reference();
create trigger reserve_connect_upi_reference before update of status on public.creator_connect_purchase_requests
for each row execute function public.reserve_platform_upi_reference();

create function public.review_connect_purchase(request_id uuid, decision text, verified_amount_paise integer default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  purchase record;
begin
  if decision is null or decision not in ('approved','rejected') then return false; end if;
  update public.creator_connect_purchase_requests
  set status = decision, reviewed_at = now()
  where id = request_id and status = 'pending'
    and (decision = 'rejected' or amount_paise = verified_amount_paise)
  returning owner_id,pack_count into purchase;
  if not found then return false; end if;
  if decision = 'approved' then
    insert into public.creator_connects as wallet (owner_id,purchased) values (purchase.owner_id,purchase.pack_count * 2)
    on conflict (owner_id) do update set purchased = wallet.purchased + excluded.purchased;
  end if;
  return true;
end;
$$;
revoke all on function public.review_connect_purchase(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.review_connect_purchase(uuid,text,integer) to service_role;

commit;
