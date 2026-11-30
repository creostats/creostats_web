'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCreatorSession } from '@/lib/supabase';
import { connectPack } from '@/lib/sponsor';

export async function submitConnectPurchase(form:FormData) {
  const {client} = await requireCreatorSession();
  const input = z.object({
    pack_count:z.coerce.number().int().min(1).max(connectPack.maxPacks),
    utr:z.string().trim().regex(/^[0-9]{12}$/),
  }).safeParse({pack_count:form.get('packs'),utr:form.get('utr')});
  if (!input.success) redirect('/dashboard/sponsors/connects?status=invalid');
  const {error} = await client.from('creator_connect_purchase_requests').insert(input.data);
  const status = error?.code === '23505' ? 'duplicate' : error ? 'failed' : 'submitted';
  redirect('/dashboard/sponsors/connects?packs='+input.data.pack_count+'&status='+status);
}
