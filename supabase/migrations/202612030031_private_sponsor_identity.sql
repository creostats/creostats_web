begin;

drop policy signed_in_campaigns on public.sponsor_opportunities;
create policy read_own_sponsor_projects on public.sponsor_opportunities for select to authenticated
  using (sponsor_id = auth.uid());

create function public.anonymize_sponsor_text(value text, brand_name text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(
    regexp_replace(
      regexp_replace(
        value,
        '(https?://|www[.])[^[:space:]<>]+|[^[:space:]<>@]+@[^[:space:]<>@]+[.][[:alpha:]]{2,}|[[:alnum:]][[:alnum:].-]*[.](com|in|org|net|co|io|ai|me)(/[^[:space:]<>]*)?\M',
        '[contact hidden]','gi'),
        '@[[:alnum:]_.]+','[contact hidden]','g'),
      '\+?[0-9]([ .()-]*[0-9]){9,14}','[contact hidden]','g'),
    '(?iq)' || brand_name,'the sponsor','g');
$$;
revoke all on function public.anonymize_sponsor_text(text,text) from public,anon,authenticated;

create function public.open_sponsor_briefs()
returns table(id uuid,title text,brief text,budget text,budget_per_creator_inr integer,
  creators_needed integer,deal_type text,connect_cost integer,created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id,public.anonymize_sponsor_text(p.title,p.brand),
    public.anonymize_sponsor_text(p.brief,p.brand),
    public.anonymize_sponsor_text(p.budget,p.brand),
    p.budget_per_creator_inr,p.creators_needed,p.deal_type,p.connect_cost,p.created_at
  from public.sponsor_opportunities p
  join public.sponsor_access s on s.user_id = p.sponsor_id
  where auth.uid() is not null and p.open and p.sponsor_id <> auth.uid();
$$;
revoke all on function public.open_sponsor_briefs() from public,anon,authenticated;
grant execute on function public.open_sponsor_briefs() to authenticated;

commit;
