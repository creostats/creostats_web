import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

export const payuTransactionId = /^[a-f0-9]{24}$/;
export type PayuOrder = {txnid:string;owner_id:string;kind:'monthly'|'yearly'|'pitches';packs:number|null;amount_paise:number;mode:'test'|'live';captured_id:string|null};

export function payuConfig() {
  const mode = process.env.PAYU_MODE?.trim() || 'test';
  const key = process.env.PAYU_MERCHANT_KEY?.trim();
  const salt = process.env.PAYU_MERCHANT_SALT?.trim();
  if ((mode !== 'test' && mode !== 'live') || !key || !salt || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return null;
  return {
    mode,key,salt,
    checkout:mode === 'live' ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment',
    verify:mode === 'live' ? 'https://info.payu.in/merchant/postservice.php?form=2' : 'https://test.payu.in/merchant/postservice?form=2',
  } as const;
}

export function canUsePayu(email?:string) {
  const config = payuConfig();
  return Boolean(config && email && (config.mode === 'live' ||
    email.toLowerCase() === process.env.PAYU_TEST_EMAIL?.trim().toLowerCase()));
}

export function payuAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  });
}

type PayuConfig = NonNullable<ReturnType<typeof payuConfig>>;
const sha512 = (fields:string[])=>createHash('sha512').update(fields.join('|')).digest('hex');

export function signPayuCheckout(config:PayuConfig,fields:Record<string,string>) {
  return sha512([config.key,fields.txnid,fields.amount,fields.productinfo,fields.firstname,fields.email,
    ...Array<string>(10).fill(''),config.salt]);
}

export function validPayuCallback(config:PayuConfig,form:URLSearchParams) {
  const hash = form.get('hash') ?? '';
  if (!/^[a-f0-9]{128}$/i.test(hash) || form.get('key') !== config.key) return false;
  const read = (name:string)=>form.get(name) ?? '';
  const charges = read('additional_charges') || read('additionalCharges');
  const expected = sha512([...(charges ? [charges] : []),config.salt,read('status'),
    '', '', '', '', '',read('udf5'),read('udf4'),read('udf3'),read('udf2'),read('udf1'),
    read('email'),read('firstname'),read('productinfo'),read('amount'),read('txnid'),config.key]);
  return timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(expected,'hex'));
}

const verifiedResponse = z.object({
  transaction_details:z.record(z.string(),z.object({
    txnid:z.string(),status:z.string(),unmappedstatus:z.string().optional(),
    amt:z.union([z.string(),z.number()]),mihpayid:z.union([z.string(),z.number()]),
  })),
});

export async function reconcilePayuOrder(txnid:string) {
  const config = payuConfig();
  if (!config || !payuTransactionId.test(txnid)) return false;
  const admin = payuAdmin();
  const {data:order,error} = await admin.from('platform_payu_orders').select('*').eq('txnid',txnid).maybeSingle<PayuOrder>();
  if (error) throw new Error('PayU order lookup failed');
  if (!order || order.mode !== config.mode) return false;
  if (order.captured_id) return true;

  const command = 'verify_payment';
  const response = await fetch(config.verify,{
    method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000),
    body:new URLSearchParams({key:config.key,command,var1:txnid,hash:sha512([config.key,command,txnid,config.salt])}),
  });
  if (!response.ok) throw new Error('PayU verification unavailable');
  const verified = verifiedResponse.safeParse(await response.json()).data?.transaction_details[txnid];
  if (!verified || verified.txnid !== txnid || verified.status !== 'success' || verified.unmappedstatus !== 'captured') return false;
  const amount = String(verified.amt);
  const parts = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount);
  const paise = parts ? Number(parts[1])*100 + Number((parts[2] ?? '').padEnd(2,'0')) : NaN;
  if (paise !== order.amount_paise) return false;

  const {data,error:fulfillmentError} = await admin.rpc('fulfill_platform_payu_order',{
    order_txnid:txnid,verified_mode:config.mode,verified_amount:paise,verified_capture_id:String(verified.mihpayid),
  });
  if (fulfillmentError) throw new Error('PayU fulfillment failed');
  return data === true;
}
