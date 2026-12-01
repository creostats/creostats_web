import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const configuredOrigin = URL.parse(process.env.NEXT_PUBLIC_SITE_URL?.trim() || '');
const vercelProduction = process.env.VERCEL_ENV === 'production';
const localHostnames = new Set(['localhost','127.0.0.1','[::1]']);
const validOrigin = configuredOrigin && ['http:','https:'].includes(configuredOrigin.protocol)
  && (!vercelProduction || !localHostnames.has(configuredOrigin.hostname))
    ? configuredOrigin.origin
    : undefined;
export const origin = validOrigin ?? (vercelProduction ? 'https://creostats.com' : 'http://localhost:3000');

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
export async function requireCreatorSession(workspace?:'sponsor', options?:{offerSignup?:boolean}) {
  const params = new URLSearchParams();
  if (workspace === 'sponsor') params.set('workspace','sponsor');
  if (options?.offerSignup) params.set('mode','signup');
  const login = params.size ? '/login?'+params : '/login';
  if (!configured) redirect(login);
  const client = await db();
  const { data } = await client.auth.getUser();
  if (!data.user) redirect(login);
  return { client, user: data.user };
}
