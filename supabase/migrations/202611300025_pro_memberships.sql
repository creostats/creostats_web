begin;

alter table public.creator_pro_access add column expires_at timestamptz;
alter policy read_own_pro_access on public.creator_pro_access
  using (owner_id = auth.uid() and (expires_at is null or expires_at > now()));

create table public.creator_pro_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan text not null check (plan in ('monthly','yearly')),
  amount_paise integer generated always as (case plan when 'monthly' then 9900 when 'yearly' then 99900 end) stored,
  utr text not null check (utr ~ '^[0-9]{12}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index creator_pro_request_active_reference
  on public.creator_pro_requests (owner_id, utr) where status <> 'rejected';
create unique index creator_pro_request_approved_reference
  on public.creator_pro_requests (utr) where status = 'approved';

alter table public.creator_pro_requests enable row level security;
revoke all on public.creator_pro_requests from public, anon, authenticated;
grant select, insert(plan,utr) on public.creator_pro_requests to authenticated;
grant select on public.creator_pro_requests to service_role;
create policy read_own_pro_requests on public.creator_pro_requests for select to authenticated
  using (owner_id = auth.uid());
create policy submit_own_pro_request on public.creator_pro_requests for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending');

create function public.review_creator_pro_request(request_id uuid, decision text, verified_amount_paise integer default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  request_record record;
  membership_term interval;
begin
  if decision is null or decision not in ('approved','rejected') then
    return false;
  end if;

  update public.creator_pro_requests
  set status = decision, reviewed_at = now()
  where id = request_id and status = 'pending'
    and (decision = 'rejected' or amount_paise = verified_amount_paise)
  returning owner_id, plan into request_record;
  if not found then
    return false;
  end if;

  if decision = 'approved' then
    membership_term := case request_record.plan when 'monthly' then interval '1 month' else interval '1 year' end;
    insert into public.creator_pro_access as access (owner_id, expires_at)
    values (request_record.owner_id, now() + membership_term)
    on conflict (owner_id) do update
    set expires_at = case when access.expires_at is null then null
      else greatest(access.expires_at, now()) + membership_term end;
  end if;
  return true;
end;
$$;

revoke all on function public.review_creator_pro_request(uuid,text,integer) from public, anon, authenticated;
grant execute on function public.review_creator_pro_request(uuid,text,integer) to service_role;

create or replace function public.enforce_creator_pro_design() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  premium_fonts text[] := array['caveat','dancing-script','pacifico','archivo-black','cormorant-garamond'];
  active_typography jsonb := new.content->'typography'->(new.content->>'theme');
  requires_pro boolean;
begin
  if jsonb_typeof(new.content->'featuredCards') = 'array'
     and jsonb_array_length(new.content->'featuredCards') > 12 then
    raise exception 'A creator page can have up to 12 featured cards';
  end if;

  requires_pro := coalesce(new.content->>'font' = any(premium_fonts),false)
    or coalesce(active_typography->>'headingFont' = any(premium_fonts),false)
    or coalesce(active_typography->>'bodyFont' = any(premium_fonts),false);

  if requires_pro and not exists (
    select 1 from public.creator_sites sites
    join public.creator_pro_access access on access.owner_id = sites.owner_id
    where sites.username = new.username and (access.expires_at is null or access.expires_at > now())
  ) then
    raise exception using errcode = 'LC001', message = 'Pro is required for these fonts';
  end if;
  if (new.content->'animateProfile' = 'true'::jsonb or new.content->>'mascot' in ('cat','rabbit','fox')) and not exists (
    select 1 from public.creator_sites sites
    join public.creator_pro_access access on access.owner_id = sites.owner_id
    where sites.username = new.username and (access.expires_at is null or access.expires_at > now())
  ) then
    raise exception using errcode = 'LC004', message = 'Pro is required for profile animations and mascots';
  end if;
  return new;
end;
$$;

create or replace function public.enforce_creator_media() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  creator_id uuid;
  media_kind text;
  media_path text;
begin
  select owner_id into creator_id from public.creator_sites where username = new.username;
  foreach media_kind in array array['icon','banner','header'] loop
    media_path := new.content->>(media_kind || 'Path');
    if media_path is null then continue; end if;
    if media_path !~ ('^' || creator_id::text || '/' || media_kind || '/[0-9a-f-]{36}\.' || case when media_kind = 'header' then '(png|jpg|webp|mp4|webm)$' else '(png|jpg|webp)$' end)
      or not exists (select 1 from storage.objects where bucket_id = 'creator-media' and name = media_path) then
      raise exception 'Invalid profile image';
    end if;
    if media_kind in ('banner','header') and not exists (
      select 1 from public.creator_pro_access where owner_id = creator_id and (expires_at is null or expires_at > now())
    ) then
      raise exception 'Pro access is required to publish banner or header media';
    end if;
  end loop;
  return new;
end;
$$;

create or replace function public.enforce_product_media() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  creator_id uuid;
  media_kind text;
  media_path text;
begin
  select owner_id into creator_id from public.creator_sites where username = new.username;
  foreach media_kind in array array['icon','cover'] loop
    media_path := case when media_kind = 'icon' then new.icon_path else new.cover_path end;
    if media_path is null then continue; end if;
    if tg_op = 'UPDATE' then
      if media_path is not distinct from (case when media_kind = 'icon' then old.icon_path else old.cover_path end) then
        continue;
      end if;
    end if;
    if not exists (select 1 from public.creator_pro_access where owner_id = creator_id and (expires_at is null or expires_at > now()))
      or media_path !~ ('^' || creator_id::text || '/product-' || media_kind || '/[0-9a-f-]{36}\.(png|jpg|webp)$')
      or not exists (select 1 from storage.objects where bucket_id = 'creator-media' and name = media_path) then
      raise exception using errcode = 'LC002', message = 'Pro access and an owned product image are required';
    end if;
  end loop;
  return new;
end;
$$;

create or replace function public.enforce_product_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  creator_id uuid;
  has_pro boolean;
begin
  if tg_op = 'UPDATE' then
    if not new.published or old.published then
      return new;
    end if;
  end if;

  select owner_id into creator_id from public.creator_sites
    where username = new.username for update;
  select exists(select 1 from public.creator_pro_access where owner_id = creator_id and (expires_at is null or expires_at > now())) into has_pro;

  if tg_op = 'INSERT' then
    if (select count(*) from public.external_products where username = new.username)
        >= (case when has_pro then 5 else 1 end) then
      raise exception 'Store listing limit reached' using errcode = 'LC003';
    end if;
  elsif not has_pro and exists (
    select 1 from public.external_products
    where username = new.username and published and id <> new.id
  ) then
    raise exception 'The free plan allows one published product' using errcode = 'LC003';
  end if;
  return new;
end;
$$;

commit;
