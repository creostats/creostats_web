begin;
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
    where sites.username = new.username
  ) then
    raise exception using errcode = 'LC001', message = 'Pro is required for these fonts';
  end if;
  if (new.content->'animateProfile' = 'true'::jsonb or new.content->>'mascot' in ('cat','rabbit','fox')) and not exists (
    select 1 from public.creator_sites sites
    join public.creator_pro_access access on access.owner_id = sites.owner_id
    where sites.username = new.username
  ) then
    raise exception using errcode = 'LC004', message = 'Pro is required for profile animations and mascots';
  end if;
  return new;
end;
$$;
commit;
