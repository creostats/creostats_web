'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { configured, db } from '@/lib/supabase';

export async function joinPartnerWaitlist(form:FormData) {
  const input = z.object({
    email:z.string().trim().toLowerCase().max(254).pipe(z.email()),
    partner_kind:z.enum(['brand','investor']),
  }).safeParse({email:form.get('email'),partner_kind:form.get('role')});
  if (!input.success) redirect('/partners?status=invalid');
  if (!configured) redirect('/partners?status=unavailable');
  const client = await db();
  const {error} = await client.rpc('join_partner_waitlist',input.data);
  redirect('/partners?status='+(error ? 'unavailable' : 'joined'));
}
