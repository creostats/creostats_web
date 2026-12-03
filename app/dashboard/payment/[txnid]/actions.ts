'use server';

import { redirect } from 'next/navigation';
import { requireCreatorSession } from '@/lib/supabase';
import { payuTransactionId, reconcilePayuOrder } from '@/lib/payu';

export async function checkPayuPayment(txnid:string) {
  if (!payuTransactionId.test(txnid)) redirect('/dashboard');
  const {client,user} = await requireCreatorSession();
  const {data:order} = await client.from('platform_payu_orders').select('txnid').eq('txnid',txnid).eq('owner_id',user.id).maybeSingle();
  if (!order) redirect('/dashboard');
  let captured = false;
  try { captured = await reconcilePayuOrder(txnid); }
  catch { /* A temporary failure should not produce a second checkout. */ }
  redirect('/dashboard/payment/'+txnid+(captured ? '' : '?status=pending'));
}
