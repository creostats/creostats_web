'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCreatorSession } from '@/lib/supabase';
import { fulfillmentKind, privateDeliveryUrl } from '@/lib/store';

export async function setupFulfillment(form: FormData) {
  const {client} = await requireCreatorSession();
  const input = z.object({product_id:z.uuid(),kind:fulfillmentKind,delivery_url:privateDeliveryUrl.nullable()})
    .safeParse({product_id:form.get('product_id'),kind:form.get('kind'),delivery_url:form.get('delivery_url') || null});
  if (!input.success || (input.data.kind !== 'request' && !input.data.delivery_url)) {
    redirect('/dashboard/store?orderStatus=details#upi-orders');
  }
  const scheduled = input.data.kind === 'call' || input.data.kind === 'webinar';
  const lines = String(form.get('schedule') ?? '').split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const dates = lines.map(line=>new Date(line+'+05:30'));
  const duration = Number(form.get('duration_minutes'));
  const capacity = input.data.kind === 'webinar' ? Number(form.get('capacity')) : 1;
  if (scheduled && (lines.length < 1 || lines.length > (input.data.kind === 'webinar' ? 1 : 30)
    || lines.some(line=>!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(line))
    || dates.some(date=>!Number.isFinite(date.getTime()))
    || !z.number().int().min(5).max(480).safeParse(duration).success
    || !z.number().int().min(1).max(10000).safeParse(capacity).success)) {
    redirect('/dashboard/store?orderStatus=schedule#upi-orders');
  }
  const schedule = scheduled ? [...new Set(dates.map(date=>date.toISOString()))] : [];
  const {error} = await client.from('store_fulfillment').upsert({
    ...input.data,schedule,capacity,duration_minutes:scheduled ? duration : 30,
  });
  redirect('/dashboard/store?orderStatus='+(error ? 'failed' : 'saved')+'#upi-orders');
}

export async function reviewOrder(form: FormData) {
  const {client} = await requireCreatorSession();
  const input = z.object({order_id:z.uuid(),decision:z.enum(['approved','rejected']),response:z.string().trim().max(2000)})
    .safeParse({order_id:form.get('order_id'),decision:form.get('decision'),response:form.get('response')});
  if (!input.success) redirect('/dashboard/store?orderStatus=details#upi-orders');
  const {data,error} = await client.rpc('review_store_order',input.data);
  redirect('/dashboard/store?orderStatus='+(error || !data ? 'review-failed' : input.data.decision)+'#upi-orders');
}
