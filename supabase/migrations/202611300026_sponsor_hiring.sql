begin;

create table public.sponsor_verification_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brand text not null check (char_length(trim(brand)) between 1 and 80),
  website text not null check (char_length(website) <= 500 and website ~ '^https://[^[:space:]]+$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index sponsor_verification_active_request on public.sponsor_verification_requests (owner_id)
  where status in ('pending','approved');

alter table public.sponsor_verification_requests enable row level security;
revoke all on public.sponsor_verification_requests from public, anon, authenticated;
grant select, insert(brand,website) on public.sponsor_verification_requests to authenticated;
grant select on public.sponsor_verification_requests to service_role;

create policy read_own_sponsor_verification on public.sponsor_verification_requests for select to authenticated
  using (owner_id = auth.uid());
create policy submit_own_sponsor_verification on public.sponsor_verification_requests for insert to authenticated
  with check (
    owner_id = auth.uid() and status = 'pending'
    and not exists (select 1 from public.sponsor_access where user_id = auth.uid())
  );

create function public.review_sponsor_verification(request_id uuid, decision text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  applicant uuid;
begin
  if decision is null or decision not in ('approved','rejected') then return false; end if;
  update public.sponsor_verification_requests
  set status = decision, reviewed_at = now()
  where id = request_id and status = 'pending'
  returning owner_id into applicant;
  if not found then return false; end if;
  if decision = 'approved' then
    insert into public.sponsor_access (user_id) values (applicant) on conflict do nothing;
  end if;
  return true;
end;
$$;
revoke all on function public.review_sponsor_verification(uuid,text) from public, anon, authenticated;
grant execute on function public.review_sponsor_verification(uuid,text) to service_role;

alter table public.sponsor_applications add column selected boolean not null default false;
create unique index one_selected_creator_per_sponsor_project
  on public.sponsor_applications (opportunity_id) where selected;

create function public.select_sponsor_creator(campaign_id uuid, applicant_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.sponsor_opportunities
  where id = campaign_id and sponsor_id = auth.uid() and open
    and exists (select 1 from public.sponsor_access where user_id = auth.uid())
  for update;
  if not found then return false; end if;

  update public.sponsor_applications set selected = true
  where opportunity_id = campaign_id and creator_id = applicant_id;
  if not found then return false; end if;

  update public.sponsor_opportunities set open = false where id = campaign_id;
  return true;
end;
$$;
revoke all on function public.select_sponsor_creator(uuid,uuid) from public, anon, authenticated;
grant execute on function public.select_sponsor_creator(uuid,uuid) to authenticated;

commit;
