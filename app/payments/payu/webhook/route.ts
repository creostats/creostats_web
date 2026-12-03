import { payuConfig, payuTransactionId, reconcilePayuOrder, validPayuCallback } from '@/lib/payu';

export async function POST(request:Request) {
  const config = payuConfig();
  if (!config) return new Response(null,{status:503});
  const form = new URLSearchParams(await request.text());
  const txnid = form.get('txnid') ?? '';
  if (!payuTransactionId.test(txnid) || !validPayuCallback(config,form)) return new Response(null,{status:400});
  if (form.get('status') !== 'success') return new Response(null,{status:204});
  try {
    const captured = await reconcilePayuOrder(txnid);
    return new Response(null,{status:captured ? 204 : 503});
  } catch {
    return new Response(null,{status:503});
  }
}
