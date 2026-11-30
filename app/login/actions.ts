'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { usernameSchema } from '@/lib/site';
import { configured, db, origin } from '@/lib/supabase';

export async function signIn(form: FormData) {
  const sponsor = form.get('workspace') === 'sponsor';
  if (!configured) redirect(sponsor ? '/login?status=setup&workspace=sponsor' : '/login?status=setup');
  const client = await db();
  const username = sponsor ? undefined : usernameSchema.safeParse(form.get('username')).data;
  const callback = new URL('/auth/callback', origin);
  const jar = await cookies();
  if (username) {
    jar.set('linkcreova_claim', username, {
      httpOnly: true, sameSite: 'lax', secure: callback.protocol === 'https:', path: '/', maxAge: 3600,
    });
  } else {
    jar.delete('linkcreova_claim');
  }
  if (sponsor) {
    jar.set('linkcreova_workspace','sponsor',{httpOnly:true,sameSite:'lax',secure:callback.protocol === 'https:',path:'/',maxAge:3600});
  } else {
    jar.delete('linkcreova_workspace');
  }
  const signingUp = form.get('mode') === 'signup';
  const statusUrl = (status: string) =>
    '/login?' + new URLSearchParams({status, ...(sponsor ? {workspace:'sponsor'} : {}), ...(username ? {username} : {}), ...(signingUp ? {mode: 'signup'} : {})});
  if (form.get('provider') === 'google') {
    const {data,error} = await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback.href}});
    if (error || !data.url) redirect(statusUrl('google'));
    redirect(data.url);
  }
  const email = z.email().safeParse(form.get('email'));
  if (!email.success) redirect(statusUrl('email'));
  const password = form.get('password');
  if (typeof password !== 'string' || !password || password.length > 256 || (signingUp && password.length < 8)) {
    redirect(statusUrl('password'));
  }

  if (signingUp) {
    const {data,error} = await client.auth.signUp({
      email:email.data,
      password,
      options:{emailRedirectTo:callback.href},
    });
    if (error) redirect(statusUrl('signup-failed'));
    if (!data.session) redirect(statusUrl('confirm'));
  } else {
    const {error} = await client.auth.signInWithPassword({email:email.data,password});
    if (error) redirect(statusUrl(error.code === 'email_not_confirmed' ? 'confirm' : 'credentials'));
  }

  jar.delete('linkcreova_claim');
  jar.delete('linkcreova_workspace');
  if (sponsor) redirect('/dashboard/sponsor');
  redirect(username ? '/dashboard?' + new URLSearchParams({username}) : '/dashboard');
}