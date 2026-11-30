begin;
alter table public.sponsor_opportunities add column deal_type text not null default 'paid'
  check (deal_type in ('paid','barter'));
grant insert(deal_type) on public.sponsor_opportunities to authenticated;
commit;
