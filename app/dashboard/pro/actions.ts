'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCreatorSession } from '@/lib/supabase';

export async function submitProPayment(form:FormData) {
  const {client} = await requireCreatorSession();
  const input = z.object({plan:z.enum(['monthly','yearly']),utr:z.string().trim().regex(/^[0-9]{12}$/)})
    .safeParse({plan:form.get('plan'),utr:form.get('utr')});
  if (!input.success) redirect('/dashboard/pro?status=invalid');
  const {error} = await client.from('creator_pro_requests').insert(input.data);
  redirect('/dashboard/pro?plan='+input.data.plan+'&status='+(error?.code === '23505' ? 'duplicate' : error ? 'failed' : 'submitted'));
}
