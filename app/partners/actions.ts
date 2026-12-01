'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { configured, db } from '@/lib/supabase';

export async function joinPartnerWaitlist(form:FormData) {
  const email = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(form.get('email'));
  if (!email.success) redirect('/partners?status=invalid');
  if (!configured) redirect('/partners?status=unavailable');
  const client = await db();
  const {error} = await client.rpc('join_partner_waitlist',{email:email.data,partner_kind:'brand'});
  redirect('/partners?status='+(error ? 'unavailable' : 'joined'));
}
