begin;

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
  select exists(select 1 from public.creator_pro_access where owner_id = creator_id) into has_pro;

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

drop trigger enforce_product_limit on public.external_products;
create trigger enforce_product_limit before insert or update of published on public.external_products
for each row execute function public.enforce_product_limit();

with ranked as (
  select p.id, row_number() over (partition by p.username order by p.created_at desc, p.id) as position
  from public.external_products p
  join public.creator_sites s on s.username = p.username
  where p.published and not exists (
    select 1 from public.creator_pro_access a where a.owner_id = s.owner_id
  )
)
update public.external_products p set published = false
from ranked where p.id = ranked.id and ranked.position > 1;

commit;
