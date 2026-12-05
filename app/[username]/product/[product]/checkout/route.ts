import { NextResponse } from 'next/server';
import { loadSite } from '@/lib/public-site';
import { db } from '@/lib/supabase';
import { checkoutDetails, productSlug } from '@/lib/store';

type CheckoutContext = {params:Promise<{username:string;product:string}>};

export function GET(request:Request,context:CheckoutContext) {
  return checkout(request,context,false);
}

export async function POST(request:Request,context:CheckoutContext) {
  const form = await request.formData().catch(()=>null);
  return checkout(request,context,form?.get('accept_payment_policy') === 'on');
}

async function checkout(request:Request,{params}:CheckoutContext,accepted:boolean) {
  const {username,product} = await params;
  if (!productSlug.safeParse(product).success || !await loadSite(username)) return new Response('Product not found.',{status:404});
  const client = await db();
  const {data,error} = await client.from('external_products').select('checkout_mode,checkout_url,upi_id,upi_payee,price_paise').eq('username',username).eq('slug',product).eq('published',true).maybeSingle();
  if (error) return new Response('Checkout could not load.',{status:500});
  const target = checkoutDetails.safeParse(data);
  if (!target.success || target.data.checkout_mode === 'upi') return new Response('Product not found.',{status:404});
  if (target.data.checkout_mode === 'external' && !accepted) {
    return NextResponse.redirect(new URL('/'+username+'/product/'+product,request.url),303);
  }
  if (target.data.checkout_mode === 'external') await client.rpc('record_external_product_event',{site_name:username,product_slug:product,event_kind:'checkout_click'});
  return NextResponse.redirect(target.data.checkout_url,{status:303,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
