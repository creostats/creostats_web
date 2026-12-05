'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCreatorSession } from '@/lib/supabase';
import { checkoutDetails, isWhatsAppProduct, parseRupees, whatsappNumber, readWhatsAppNumber, productFields } from '@/lib/store';

export async function saveProduct(form:FormData) {
  const {client,user} = await requireCreatorSession();
  const data = productFields.safeParse({product_type:form.get('product_type'),name:form.get('name'),description:form.get('description'),published:form.get('published')==='on'});
  if (form.get('accept_store_policy') !== 'on') redirect('/dashboard/store?status=policy');
  const id = form.get('id');
  const checkout = checkoutDetails.safeParse({
    checkout_mode:form.get('checkout_mode'),
    checkout_url:form.get('checkout_url'),
    upi_id:form.get('upi_id'),
    upi_payee:form.get('upi_payee'),
    price_paise:parseRupees(form.get('price_rupees')),
  });
  if (!data.success || !checkout.success) redirect('/dashboard/store?status=invalid');
  if (data.data.product_type === 'membership' && checkout.data.checkout_mode !== 'external') {
    redirect('/dashboard/store?status=membership-checkout');
  }
  if (checkout.data.checkout_mode === 'external' && new URL(checkout.data.checkout_url).hostname === 'calendly.com'
    && data.data.product_type !== 'consultation') redirect('/dashboard/store?status=booking-type');

  const details = {
    checkout_url:null, upi_id:null, upi_payee:null, price_paise:null,
    ...checkout.data,
  };
  const whatsApp = isWhatsAppProduct(data.data.product_type);
  const contact = whatsappNumber.safeParse(readWhatsAppNumber(form));
  if (whatsApp && (!contact.success || checkout.data.checkout_mode === 'free')) {
    redirect('/dashboard/store?status=whatsapp-details');
  }
  const artwork: {icon_path?:string|null;cover_path?:string|null} = {};
  for (const field of ['icon_path','cover_path'] as const) {
    const value = form.get(field);
    if (value === null) continue;
    if (typeof value !== 'string' || value.length > 115) redirect('/dashboard/store?status=artwork');
    artwork[field] = value || null;
  }
  const values = {...data.data,seller_policy_accepted_at:new Date().toISOString(),...details,...artwork,whatsapp_number:whatsApp ? contact.data : null};
  if (id) {
    const parsedId = z.uuid().safeParse(id);
    if (!parsedId.success) redirect('/dashboard/store?status=invalid');
    const {error} = await client.from('external_products').update(values).eq('id',parsedId.data).select('id').single();
    redirect('/dashboard/store?status='+(error?.code === 'LC020' ? 'blocked' : error?.code === 'LC002' ? 'artwork' : error?.code === 'LC003' ? 'limit' : error ? 'failed' : 'saved'));
  }
  const {data:site} = await client.from('creator_sites').select('username').eq('owner_id',user.id).maybeSingle();
  if (!site) redirect('/dashboard');
  const [pro, listings] = await Promise.all([
    client.from('creator_pro_access').select('owner_id').eq('owner_id',user.id).maybeSingle(),
    client.from('external_products').select('id',{count:'exact',head:true}).eq('username',site.username),
  ]);
  if (pro.error || listings.error) redirect('/dashboard/store?status=failed');
  if ((listings.count ?? 0) >= (pro.data ? 5 : 1)) redirect('/dashboard/store?status=limit');
  const base = data.data.name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,'-').slice(0,60).replace(/^-+|-+$/g,'') || 'product';
  let slug = base;
  for (let attempt = 0; attempt < 3; attempt++) {
    const {error} = await client.from('external_products').insert({...values,username:site.username,slug});
    if (!error) redirect('/dashboard/store?status=saved');
    if (error.code === 'LC002') redirect('/dashboard/store?status=artwork');
    if (error.code === 'LC003') redirect('/dashboard/store?status=limit');
    if (error.code !== '23505') break;
    const suffix = crypto.randomUUID().slice(0,8);
    slug = base.slice(0,51).replace(/-+$/,'') + '-' + suffix;
  }
  redirect('/dashboard/store?status=failed');
}
