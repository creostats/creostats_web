begin;
create table public.creator_chai_tips (
  id uuid primary key default gen_random_uuid(),
  username text not null references public.creator_sites(username) on delete cascade,
  payment_ref text not null check (payment_ref ~ '^[0-9]{12}$'),
  fan_name text not null check (char_length(trim(fan_name)) between 1 and 60),
  message text not null check (char_length(trim(message)) between 1 and 300),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique(username,payment_ref)
);
alter table public.creator_chai_tips enable row level security;
revoke all on public.creator_chai_tips from anon,authenticated;
grant select, update(status) on public.creator_chai_tips to authenticated;
create policy own_chai_tips on public.creator_chai_tips for select to authenticated
using (exists (select 1 from public.creator_sites s where s.username=creator_chai_tips.username and s.owner_id=auth.uid()));
create policy moderate_chai_tips on public.creator_chai_tips for update to authenticated
using (status='pending' and exists (select 1 from public.creator_sites s where s.username=creator_chai_tips.username and s.owner_id=auth.uid()))
with check (status in ('approved','rejected') and exists (select 1 from public.creator_sites s where s.username=creator_chai_tips.username and s.owner_id=auth.uid()));

create function public.submit_chai_tip(handle text, reference text, sender text, note text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not exists (
    select 1 from public.published_sites s
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(s.content->'featuredCards')='array' then s.content->'featuredCards'
           else jsonb_build_array(s.content->'featured') end
    ) as items(card)
    where s.username=handle and card->>'kind'='support'
      and card->>'upiId' ~ '^[A-Za-z0-9][A-Za-z0-9._-]*@[A-Za-z0-9][A-Za-z0-9-]*$' and length(trim(card->>'upiPayee')) between 1 and 80
  ) then raise exception 'Chai tips are unavailable'; end if;
  insert into public.creator_chai_tips(username,payment_ref,fan_name,message)
    values(handle,trim(reference),trim(sender),trim(note));
end;
$$;
revoke all on function public.submit_chai_tip(text,text,text,text) from public;
grant execute on function public.submit_chai_tip(text,text,text,text) to anon,authenticated;

create function public.public_chai_notes(handle text)
returns table (fan_name text, message text)
language sql stable security definer set search_path='' as $$
  select t.fan_name,t.message from public.creator_chai_tips t
  join public.published_sites s on s.username=t.username
  where t.username=handle and t.status='approved'
  order by t.created_at desc limit 12;
$$;
revoke all on function public.public_chai_notes(text) from public;
grant execute on function public.public_chai_notes(text) to anon,authenticated;
commit;
