begin;

alter table public.external_products
  add column product_type text not null default 'other'
  check (product_type in ('course','consultation','pdf','other'));

grant insert(product_type), update(product_type) on public.external_products to authenticated;

create table public.sponsor_opportunities (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references auth.users(id) on delete cascade,
  brand text not null check (char_length(trim(brand)) between 1 and 80),
  title text not null check (char_length(trim(title)) between 1 and 100),
  brief text not null check (char_length(trim(brief)) between 1 and 2000),
  budget text not null check (char_length(trim(budget)) between 1 and 80),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.creator_connects (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  remaining integer not null default 10 check (remaining >= 0)
);
create table public.sponsor_applications (
  opportunity_id uuid not null references public.sponsor_opportunities(id) on delete cascade,
  creator_id uuid not null references auth.users(id) on delete cascade,
  creator_username text not null,
  proposal text not null check (char_length(trim(proposal)) between 1 and 1500),
  created_at timestamptz not null default now(),
  primary key (opportunity_id,creator_id)
);
create index sponsor_applications_by_creator on public.sponsor_applications(creator_id);

alter table public.sponsor_opportunities enable row level security;
alter table public.creator_connects enable row level security;
alter table public.sponsor_applications enable row level security;
revoke all on public.sponsor_opportunities,public.creator_connects,public.sponsor_applications from anon,authenticated;
grant select on public.sponsor_opportunities,public.creator_connects,public.sponsor_applications to authenticated;
grant insert(sponsor_id,brand,title,brief,budget) on public.sponsor_opportunities to authenticated;
grant update(open) on public.sponsor_opportunities to authenticated;

create policy signed_in_campaigns on public.sponsor_opportunities for select to authenticated
using (open or sponsor_id = auth.uid());
create policy own_campaign_insert on public.sponsor_opportunities for insert to authenticated
with check (sponsor_id = auth.uid());
create policy own_campaign_update on public.sponsor_opportunities for update to authenticated
using (sponsor_id = auth.uid()) with check (sponsor_id = auth.uid());
create policy own_connects on public.creator_connects for select to authenticated using (owner_id = auth.uid());
create policy application_parties on public.sponsor_applications for select to authenticated using (
  creator_id = auth.uid() or exists (
    select 1 from public.sponsor_opportunities o
    where o.id = opportunity_id and o.sponsor_id = auth.uid()
  )
);

create function public.apply_to_sponsor(opportunity uuid, pitch text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
  handle text;
begin
  select username into handle from public.creator_sites where owner_id = account;
  if handle is null then raise exception using errcode='LC010', message='Create a creator site first'; end if;

  perform 1 from public.sponsor_opportunities
  where id = opportunity and open and sponsor_id <> account for share;
  if not found then raise exception using errcode='LC011', message='Campaign is unavailable'; end if;

  insert into public.sponsor_applications(opportunity_id,creator_id,creator_username,proposal)
  values (opportunity,account,handle,trim(pitch))
  on conflict do nothing;
  if not found then raise exception using errcode='LC012', message='Already applied'; end if;

  insert into public.creator_connects(owner_id) values(account) on conflict do nothing;
  update public.creator_connects set remaining = remaining - 1 where owner_id = account and remaining > 0;
  if not found then raise exception using errcode='LC013', message='No Connects remaining'; end if;
end;
$$;
revoke all on function public.apply_to_sponsor(uuid,text) from public;
grant execute on function public.apply_to_sponsor(uuid,text) to authenticated;

commit;
