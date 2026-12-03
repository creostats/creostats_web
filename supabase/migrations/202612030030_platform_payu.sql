begin;

create table public.platform_payu_orders (
  txnid text primary key check (txnid ~ '^[a-f0-9]{24}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('monthly','yearly','pitches')),
  packs integer,
  amount_paise integer not null,
  mode text not null check (mode in ('test','live')),
  captured_id text check (captured_id ~ '^[0-9]{1,40}$'),
  created_at timestamptz not null default now(),
  captured_at timestamptz,
  unique (mode,captured_id),
  check ((kind = 'monthly' and packs is null and amount_paise = 9900)
      or (kind = 'yearly' and packs is null and amount_paise = 99900)
      or (kind = 'pitches' and packs is not null and packs between 1 and 100 and amount_paise = packs * 1000))
);
alter table public.platform_payu_orders enable row level security;
revoke all on public.platform_payu_orders from public,anon,authenticated;
grant select on public.platform_payu_orders to authenticated;
grant select,insert on public.platform_payu_orders to service_role;
create policy read_own_payu_orders on public.platform_payu_orders for select to authenticated
  using (owner_id = auth.uid());

create function public.fulfill_platform_payu_order(
  order_txnid text, verified_mode text, verified_amount integer, verified_capture_id text
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  payment public.platform_payu_orders%rowtype;
  membership_term interval;
begin
  if verified_capture_id is null or verified_capture_id !~ '^[0-9]{1,40}$' then return false; end if;
  select * into payment from public.platform_payu_orders
  where txnid = order_txnid and mode = verified_mode and amount_paise = verified_amount
  for update;
  if not found then return false; end if;
  if payment.captured_id is not null then return payment.captured_id = verified_capture_id; end if;

  update public.platform_payu_orders set captured_id = verified_capture_id,captured_at = now()
  where txnid = payment.txnid;

  if payment.mode = 'test' then return true; end if;
  if payment.kind = 'pitches' then
    insert into public.creator_connects as wallet(owner_id,purchased) values (payment.owner_id,payment.packs * 2)
    on conflict (owner_id) do update set purchased = wallet.purchased + excluded.purchased;
  else
    membership_term := case payment.kind when 'monthly' then interval '1 month' else interval '1 year' end;
    insert into public.creator_pro_access as access(owner_id,expires_at)
    values (payment.owner_id,now() + membership_term)
    on conflict (owner_id) do update set expires_at = case when access.expires_at is null then null
      else greatest(access.expires_at,now()) + membership_term end;
  end if;
  return true;
end;
$$;
revoke all on function public.fulfill_platform_payu_order(text,text,integer,text) from public,anon,authenticated;
grant execute on function public.fulfill_platform_payu_order(text,text,integer,text) to service_role;

commit;
