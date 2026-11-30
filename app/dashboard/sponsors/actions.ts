'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCreatorSession } from '@/lib/supabase';

export async function applyCampaign(form:FormData) {
  const {client} = await requireCreatorSession();
  const opportunity = z.uuid().safeParse(form.get('opportunity'));
  const pitch = z.string().trim().min(1).max(1500).safeParse(form.get('pitch'));
  if (!opportunity.success || !pitch.success) redirect('/dashboard/sponsors?status=invalid');
  const {error} = await client.rpc('apply_to_sponsor',{opportunity:opportunity.data,pitch:pitch.data});
  const reasons:Record<string,string> = {LC010:'creator',LC011:'closed',LC012:'duplicate',LC013:'balance'};
  redirect('/dashboard/sponsors?status='+(error ? reasons[error.code] ?? 'failed' : 'applied'));
}
