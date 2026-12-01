'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { configured, db } from '@/lib/supabase';

const path = '/login/forgot-password';
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export async function requestReset(form: FormData) {
  const email = emailSchema.safeParse(form.get('email'));
  if (!configured || !email.success) redirect(path+'?status=email');
  const client = await db();
  const {error} = await client.auth.resetPasswordForEmail(email.data);
  if (error?.status === 429) redirect(path+'?status=rate');
  // Use the same response for known and unknown accounts.
  redirect(path+'?step=code');
}

export async function resetPassword(form: FormData) {
  const email = emailSchema.safeParse(form.get('email'));
  const token = z.string().trim().regex(/^[0-9]{6,10}$/).safeParse(form.get('code'));
  const password = z.string().min(8).max(256).safeParse(form.get('password'));
  if (!configured || !email.success || !token.success) redirect(path+'?step=code&status=invalid');
  if (!password.success || password.data !== form.get('confirmation')) redirect(path+'?step=code&status=password');

  const client = await db();
  const {data,error} = await client.auth.verifyOtp({email:email.data,token:token.data,type:'recovery'});
  if (error?.status === 429) redirect(path+'?step=code&status=rate');
  if (error || !data.session) redirect(path+'?step=code&status=invalid');

  const {error:updateError} = await client.auth.updateUser({password:password.data});
  await client.auth.signOut({scope:'local'});
  if (updateError) redirect(path+'?status=update');
  redirect('/login?method=password&status=password-updated');
}
