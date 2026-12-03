import { NextResponse } from 'next/server';
import { origin } from '@/lib/supabase';
import { payuConfig, payuTransactionId, reconcilePayuOrder, validPayuCallback } from '@/lib/payu';

export async function POST(request:Request) {
  const form = new URLSearchParams(await request.text());
  const txnid = form.get('txnid') ?? '';
  if (!payuTransactionId.test(txnid)) return NextResponse.redirect(new URL('/dashboard',origin),303);
  const config = payuConfig();
  if (config && validPayuCallback(config,form)) {
    try { await reconcilePayuOrder(txnid); }
    catch { /* Browser status page can retry a temporary verification failure. */ }
  }
  return NextResponse.redirect(new URL('/dashboard/payment/'+txnid,origin),303);
}
