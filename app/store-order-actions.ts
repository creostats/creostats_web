'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/supabase';
import { usernameSchema } from '@/lib/site';
import { productSlug, paise, whatsappNumber, readWhatsAppNumber } from '@/lib/store';

export async function submitOrder(username: string, product: string, price: number, form: FormData) {
  if (!usernameSchema.safeParse(username).success || !productSlug.safeParse(product).success || !paise.safeParse(price).success) {
    redirect('/');
  }
  const path = '/' + username + '/product/' + product;
  const input = z.object({buyer_whatsapp:whatsappNumber,reference:z.string().regex(/^\d{12}$/),buyer_request:z.string().trim().max(1500),slot:z.iso.datetime({offset:true}).nullable()})
    .safeParse({buyer_whatsapp:readWhatsAppNumber(form) ?? form.get('whatsapp'),reference:form.get('utr'),buyer_request:form.get('request'),slot:form.get('slot') || null});
  if (!input.success) redirect(path+'?order=invalid');
  const client = await db();
  const {data,error} = await client.rpc('submit_store_order_whatsapp',{handle:username,listing:product,expected_price:price,...input.data});
  if (error || !data) redirect(path+'?order=failed');
  redirect('/store-receipt/'+data);
}
