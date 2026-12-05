begin;

create table public.creator_previews (
  token text primary key check (token ~ '^[A-Za-z0-9_-]{16}$'),
  profile jsonb not null check (jsonb_typeof(profile) = 'object' and pg_column_size(profile) < 8192)
);
alter table public.creator_previews enable row level security;
revoke all on public.creator_previews from anon, authenticated;

create function public.read_creator_preview(preview_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select profile from public.creator_previews where token = preview_token;
$$;
revoke all on function public.read_creator_preview(text) from public;
grant execute on function public.read_creator_preview(text) to anon, authenticated;

create function public.save_creator_preview(preview_token text, preview_profile jsonb) returns text
language sql security definer set search_path = '' as $$
  insert into public.creator_previews(token, profile) values (preview_token, preview_profile)
  on conflict (token) do update set profile = excluded.profile
  returning token;
$$;
revoke all on function public.save_creator_preview(text,jsonb) from public, anon, authenticated;
grant execute on function public.save_creator_preview(text,jsonb) to service_role;

commit;
