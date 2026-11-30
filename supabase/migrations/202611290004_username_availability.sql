create or replace function public.creator_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    candidate ~ '^[a-z][a-z0-9-]{2,29}$'
    and candidate not in ('admin','api','auth','dashboard','discover','login','support','terms','privacy','pricing','legal','robots','sitemap','example')
    and not exists (select 1 from public.creator_sites where username = candidate),
    false
  );
$$;

revoke all on function public.creator_username_available(text) from public;
grant execute on function public.creator_username_available(text) to anon, authenticated;
