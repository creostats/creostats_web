begin;

create table public.partner_waitlist (
  email text not null check (length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  partner_kind text not null check (partner_kind in ('brand','investor')),
  created_at timestamptz not null default now(),
  primary key (email,partner_kind)
);
alter table public.partner_waitlist enable row level security;
revoke all on public.partner_waitlist from public, anon, authenticated;
grant select on public.partner_waitlist to service_role;

create function public.join_partner_waitlist(email text, partner_kind text) returns void
language sql security definer set search_path = '' as $$
  insert into public.partner_waitlist(email,partner_kind)
  values (lower(trim($1)),$2)
  on conflict do nothing;
$$;
revoke all on function public.join_partner_waitlist(text,text) from public, anon, authenticated;
grant execute on function public.join_partner_waitlist(text,text) to anon, authenticated;

commit;
