import Link from 'next/link';
import type { PayuOrder } from '@/lib/payu';
import type { db } from '@/lib/supabase';
import { sponsorMoney } from '@/lib/sponsor';

export async function PayuOrderHistory({client,owner,product}:{
  client:Awaited<ReturnType<typeof db>>;owner:string;product:'pro'|'pitches';
}) {
  let query = client.from('platform_payu_orders').select('txnid,kind,amount_paise,mode,captured_id')
    .eq('owner_id',owner).order('created_at',{ascending:false}).limit(8);
  query = product === 'pitches' ? query.eq('kind','pitches') : query.in('kind',['monthly','yearly']);
  const {data} = await query.returns<Pick<PayuOrder,'txnid'|'kind'|'amount_paise'|'mode'|'captured_id'>[]>();
  if (!data?.length) return null;
  return <section className="card stack">
    <h2>PayU payments</h2>
    <ul>{data.map(order=><li key={order.txnid}>
      <Link href={'/dashboard/payment/'+order.txnid}>
        {sponsorMoney(order.amount_paise/100)} · {order.captured_id ? 'Confirmed' : 'Check status'}{order.mode === 'test' ? ' · Test' : ''}
      </Link>
    </li>)}</ul>
  </section>;
}
