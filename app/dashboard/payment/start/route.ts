import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { configured, db, origin } from '@/lib/supabase';
import { canUsePayu, payuAdmin, payuConfig, signPayuCheckout } from '@/lib/payu';
import { proPlans } from '@/lib/pro';
import { connectPack } from '@/lib/sponsor';

const fallback = (kind:unknown)=>kind === 'pitches' ? '/dashboard/sponsors/pitches' : '/dashboard/pro';
const escape = (value:string)=>value.replace(/[&<>"']/g,char=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char]!);

export async function POST(request:Request) {
  if (request.headers.get('origin') !== origin) return new Response('Invalid origin',{status:403});
  const form = await request.formData();
  const kind = form.get('kind');
  const back = (status:string)=>NextResponse.redirect(new URL(fallback(kind)+'?status='+status,origin),303);
  const config = payuConfig();
  if (!configured || !config) return back('payu-unavailable');
  const client = await db();
  const {data:{user}} = await client.auth.getUser();
  if (!user) return NextResponse.redirect(new URL('/login',origin),303);
  if (!canUsePayu(user.email)) return back('payu-unavailable');

  const input = z.object({
    kind:z.enum(['monthly','yearly','pitches']),
    firstname:z.string().trim().min(1).max(60).regex(/^[^|\r\n]+$/),
    phone:z.string().trim().regex(/^[0-9]{10}$/),
    email:z.email().max(254).refine(email=>!email.includes('|')),
  }).safeParse({kind,firstname:form.get('firstname'),phone:form.get('phone'),email:user.email});
  const packs = kind === 'pitches' ? z.coerce.number().int().min(1).max(connectPack.maxPacks).safeParse(form.get('packs')).data : null;
  if (!input.success || packs === undefined) return back('payu-invalid');

  const amount = input.data.kind === 'pitches' ? (packs ?? 0)*connectPack.priceInr : proPlans[input.data.kind].price;
  const txnid = randomBytes(12).toString('hex');
  const {error} = await payuAdmin().from('platform_payu_orders').insert({
    txnid,owner_id:user.id,kind:input.data.kind,packs,amount_paise:amount*100,mode:config.mode,
  });
  if (error) return back('payu-unavailable');

  const callback = new URL('/payments/payu/return',origin).href;
  const fields:Record<string,string> = {
    key:config.key,txnid,amount:amount.toFixed(2),firstname:input.data.firstname,email:input.data.email,phone:input.data.phone,
    productinfo:input.data.kind === 'pitches' ? 'CreoStats Pitches' : 'CreoStats Pro '+input.data.kind,
    surl:callback,furl:callback,
  };
  fields.hash = signPayuCheckout(config,fields);
  const inputs = Object.entries(fields).map(([name,value])=>`<input type="hidden" name="${escape(name)}" value="${escape(value)}">`).join('');
  const nonce = randomBytes(18).toString('base64');
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Continue to PayU</title><form id="checkout" method="post" action="${config.checkout}">${inputs}<button>Continue to PayU</button></form><script nonce="${nonce}">document.getElementById('checkout').submit();</script></html>`,{
    headers:{
      'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; form-action ${new URL(config.checkout).origin}; base-uri 'none'; frame-ancestors 'none'`,
    },
  });
}
