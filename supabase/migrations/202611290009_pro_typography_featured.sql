begin;

create function public.enforce_creator_pro_design() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  premium_fonts text[] := array['caveat','dancing-script','pacifico','archivo-black','cormorant-garamond'];
  active_typography jsonb;
  requires_pro boolean;
begin
  active_typography := new.content->'typography'->(new.content->>'theme');
  requires_pro := coalesce(new.content->>'font' = any(premium_fonts),false)
    or coalesce(active_typography->>'headingFont' = any(premium_fonts),false)
    or coalesce(active_typography->>'bodyFont' = any(premium_fonts),false);

  if jsonb_typeof(new.content->'featuredCards') = 'array' then
    requires_pro := requires_pro or (
      select count(*) > 1 from jsonb_array_elements(new.content->'featuredCards') as cards(card)
      where card->>'kind' <> 'none'
    );
  end if;

  if requires_pro and not exists (
    select 1 from public.creator_sites sites
    join public.creator_pro_access access on access.owner_id = sites.owner_id
    where sites.username = new.username
  ) then
    raise exception using errcode = 'LC001', message = 'Pro is required for this design';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_creator_pro_design() from public;
create trigger enforce_creator_pro_design before insert or update of content on public.published_sites
for each row execute function public.enforce_creator_pro_design();

commit;
