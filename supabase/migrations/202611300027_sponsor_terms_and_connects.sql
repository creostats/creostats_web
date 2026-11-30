begin;

alter table public.creator_connects add column month_start date not null
  default (date_trunc('month', timezone('Asia/Kolkata', now()))::date);

create function public.current_creator_connects() returns integer
language sql stable security invoker set search_path = '' as $$
  select coalesce((
    select remaining from public.creator_connects
    where owner_id = auth.uid()
      and month_start = date_trunc('month', timezone('Asia/Kolkata', now()))::date
  ),10);
$$;
revoke all on function public.current_creator_connects() from public, anon, authenticated;
grant execute on function public.current_creator_connects() to authenticated;

create or replace function public.apply_to_sponsor(opportunity uuid, pitch text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
  handle text;
  current_month date := date_trunc('month', timezone('Asia/Kolkata', now()))::date;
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
  update public.creator_connects
  set remaining = case when month_start = current_month then remaining - 1 else 9 end,
      month_start = current_month
  where owner_id = account and (month_start <> current_month or remaining > 0);
  if not found then raise exception using errcode='LC013', message='No Connects remaining'; end if;
end;
$$;

alter table public.sponsor_opportunities
  add column budget_per_creator_inr integer check (budget_per_creator_inr >= 500),
  add column creators_needed integer not null default 1 check (creators_needed >= 1),
  add constraint barter_has_no_cash_budget check (deal_type = 'paid' or budget_per_creator_inr is null);
revoke insert(sponsor_id,brand,title,brief,budget,deal_type) on public.sponsor_opportunities from authenticated;

create table public.sponsor_project_contacts (
  project_id uuid primary key references public.sponsor_opportunities(id) on delete cascade,
  contact_email text not null check (char_length(contact_email) <= 254
    and contact_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
);
alter table public.sponsor_project_contacts enable row level security;
revoke all on public.sponsor_project_contacts from public, anon, authenticated;
grant select on public.sponsor_project_contacts to authenticated;
create policy read_own_sponsor_contact on public.sponsor_project_contacts for select to authenticated
  using (exists (select 1 from public.sponsor_opportunities p where p.id = project_id and p.sponsor_id = auth.uid()));

create function public.post_sponsor_project(
  project_brand text, project_title text, project_brief text, project_deal_type text,
  amount_per_creator integer, barter_offer text, requested_creators integer, sponsor_email text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
  project uuid;
begin
  if not exists (select 1 from public.sponsor_access where user_id = account) then
    raise exception using errcode='LC014', message='Sponsor verification is required';
  end if;
  if project_deal_type is null or project_deal_type not in ('paid','barter')
    or (project_deal_type = 'paid' and (amount_per_creator is null or amount_per_creator < 500))
    or (project_deal_type = 'barter' and (barter_offer is null or length(trim(barter_offer)) = 0)) then
    raise exception using errcode='LC015', message='Enter a valid per-creator budget or barter offer';
  end if;

  insert into public.sponsor_opportunities(sponsor_id,brand,title,brief,budget,deal_type,budget_per_creator_inr,creators_needed)
  values (account,trim(project_brand),trim(project_title),trim(project_brief),
    case when project_deal_type = 'paid' then 'INR ' || amount_per_creator::text else trim(barter_offer) end,
    project_deal_type,case when project_deal_type = 'paid' then amount_per_creator end,requested_creators)
  returning id into project;
  insert into public.sponsor_project_contacts(project_id,contact_email) values (project,trim(sponsor_email));
  return project;
end;
$$;
revoke all on function public.post_sponsor_project(text,text,text,text,integer,text,integer,text) from public,anon,authenticated;
grant execute on function public.post_sponsor_project(text,text,text,text,integer,text,integer,text) to authenticated;

drop index public.one_selected_creator_per_sponsor_project;
create index sponsor_selected_creators on public.sponsor_applications(opportunity_id) where selected;

create or replace function public.select_sponsor_creator(campaign_id uuid, applicant_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  target integer;
  selected_count integer;
begin
  select creators_needed into target from public.sponsor_opportunities
  where id = campaign_id and sponsor_id = auth.uid() and open
    and exists (select 1 from public.sponsor_access where user_id = auth.uid())
  for update;
  if not found then return false; end if;

  select count(*) into selected_count from public.sponsor_applications
  where opportunity_id = campaign_id and selected;
  if selected_count >= target then return false; end if;

  update public.sponsor_applications set selected = true
  where opportunity_id = campaign_id and creator_id = applicant_id and not selected;
  if not found then return false; end if;

  if selected_count + 1 = target then
    update public.sponsor_opportunities set open = false where id = campaign_id;
  end if;
  return true;
end;
$$;

create function public.selected_sponsor_contacts()
returns table(project_id uuid,title text,brand text,budget text,budget_per_creator_inr integer,contact_email text)
language sql stable security definer set search_path = '' as $$
  select p.id,p.title,p.brand,p.budget,p.budget_per_creator_inr,c.contact_email
  from public.sponsor_applications a
  join public.sponsor_opportunities p on p.id = a.opportunity_id
  join public.sponsor_access s on s.user_id = p.sponsor_id
  left join public.sponsor_project_contacts c on c.project_id = p.id
  where a.creator_id = auth.uid() and a.selected
  order by a.created_at desc;
$$;
revoke all on function public.selected_sponsor_contacts() from public,anon,authenticated;
grant execute on function public.selected_sponsor_contacts() to authenticated;

commit;
