import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export async function db() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        try { values.forEach(({name, value, options}) => jar.set(name, value, options)); }
        catch { /* The proxy refreshes cookies for Server Components. */ }
      },
    },
  });
}
export async function requireCreatorSession(workspace?:'sponsor') {
  const login = workspace === 'sponsor' ? '/login?workspace=sponsor' : '/login';
  if (!configured) redirect(login);
  const client = await db();
  const { data } = await client.auth.getUser();
  if (!data.user) redirect(login);
  return { client, user: data.user };
}
