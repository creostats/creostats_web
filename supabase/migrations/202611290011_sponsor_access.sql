begin;

create table public.sponsor_access (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.sponsor_access enable row level security;
revoke all on public.sponsor_access from anon, authenticated;
grant select on public.sponsor_access to authenticated;
create policy own_sponsor_access on public.sponsor_access for select to authenticated
using (user_id = auth.uid());

drop policy own_campaign_insert on public.sponsor_opportunities;
create policy own_campaign_insert on public.sponsor_opportunities for insert to authenticated
with check (
  sponsor_id = auth.uid()
  and exists (select 1 from public.sponsor_access where user_id = auth.uid())
);

commit;
