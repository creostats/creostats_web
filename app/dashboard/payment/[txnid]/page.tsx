import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireCreatorSession } from '@/lib/supabase';
import { payuTransactionId, type PayuOrder } from '@/lib/payu';
import { checkPayuPayment } from './actions';

export default async function PayuPaymentStatus({params,searchParams}:{
  params:Promise<{txnid:string}>;searchParams:Promise<{status?:string}>;
}) {
  const [{txnid},{status}] = await Promise.all([params,searchParams]);
  if (!payuTransactionId.test(txnid)) notFound();
  const {client,user} = await requireCreatorSession();
  const {data:order} = await client.from('platform_payu_orders').select('*').eq('txnid',txnid).eq('owner_id',user.id).maybeSingle<PayuOrder>();
  if (!order) notFound();
  return <main className="shell narrow stack workspace-surface">
    <h1>{order.captured_id ? 'Payment confirmed' : 'Payment not yet confirmed'}</h1>
    {order.captured_id
      ? <p>{order.mode === 'test' ? 'PayU confirmed the test payment. No membership or Pitches were credited.'
        : order.kind === 'pitches' ? 'Your Pitches have been added.' : 'Your Pro membership is active.'}</p>
      : <>
        <p>If PayU showed a success message, check the payment before trying again.</p>
        {status === 'pending' && <p role="status">PayU has not confirmed a captured payment for this order yet.</p>}
        <form action={checkPayuPayment.bind(null,txnid)}><button className="button">Check payment status</button></form>
      </>}
    <p>Reference <strong>{txnid}</strong></p>
    <Link href={order.kind === 'pitches' ? '/dashboard/sponsors/pitches' : '/dashboard/pro'}>Back to {order.kind === 'pitches' ? 'Pitches' : 'Pro'}</Link>
  </main>;
}
