import { z } from 'zod';
import { upiId, upiPayee, urlSchema } from './site';

export const productSlug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/);
export const checkoutUrl = urlSchema.refine(value=>{
  const url = new URL(value);
  return !url.port && url.pathname !== '/' && (
    ['buy.stripe.com','rzp.io','paypal.me','calendly.com'].includes(url.hostname) ||
    /^[a-z0-9-]+\.gumroad\.com$/.test(url.hostname)
  );
});
export const productTypes = {
  ebook:'eBook', pdf:'PDF', notion:'Notion template', preset:'Preset', guide:'Guide',
  course:'Video course', membership:'Membership', consultation:'1-on-1 coaching',
  whatsapp_consultation:'1-on-1 WhatsApp consultation', whatsapp_community:'Private WhatsApp community access', other:'Other digital product',
} as const;
export function isWhatsAppProduct(kind:string) {
  return kind === 'whatsapp_consultation' || kind === 'whatsapp_community';
}

export { whatsappNumber } from './site';

export function readWhatsAppNumber(form: FormData) {
  const dialCode = form.get('whatsapp_dial_code') ?? '';
  const number = form.get('whatsapp_number');
  return typeof dialCode === 'string' && /^(?:[1-9][0-9]{0,2})?$/.test(dialCode)
      && typeof number === 'string' && /^[0-9]+$/.test(number.trim())
      ? dialCode + number.trim()
      : null;
}

export const productFields = z.object({
  product_type:z.enum(Object.keys(productTypes) as [keyof typeof productTypes, ...Array<keyof typeof productTypes>]),
  name:z.string().trim().min(1).max(100),
  description:z.string().trim().max(2000),

  published:z.boolean(),
});

export const paise = z.number().int().min(1).max(10_000_000);
export const checkoutDetails = z.discriminatedUnion('checkout_mode',[
  z.object({checkout_mode:z.literal('external'),checkout_url:checkoutUrl}),
  z.object({checkout_mode:z.literal('free'),checkout_url:urlSchema}),
  z.object({checkout_mode:z.literal('upi'),upi_id:upiId,upi_payee:upiPayee,price_paise:paise}),
]);

export function parseRupees(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !/^\d{1,6}(\.\d{1,2})?$/.test(value.trim())) return null;
  const [rupees,fraction = ''] = value.trim().split('.');
  return Number(rupees) * 100 + Number(fraction.padEnd(2,'0'));
}

export function rupeeAmount(amount: number) {
  return (amount / 100).toFixed(2);
}

export function paymentLink(details: z.infer<typeof checkoutDetails>, productName: string) {
  if (details.checkout_mode !== 'upi') return details.checkout_url;
  const params = new URLSearchParams({
    pa:details.upi_id, pn:details.upi_payee, am:rupeeAmount(details.price_paise), cu:'INR', tn:productName,
  });
  return 'upi://pay?' + params.toString().replaceAll('+','%20');
}

export const fulfillmentKinds = {
  download:'Digital download',
  call:'1-on-1 consultation',
  community:'Paid WhatsApp or Telegram community',
  webinar:'Live webinar or workshop',
  request:'Custom request, shoutout or audit',
} as const;

export const fulfillmentKind = z.enum(Object.keys(fulfillmentKinds) as [keyof typeof fulfillmentKinds, ...Array<keyof typeof fulfillmentKinds>]);
export const privateDeliveryUrl = z.url({protocol:/^https$/}).max(1000);

export function formatStoreTime(value: string) {
  return new Intl.DateTimeFormat('en-IN',{
    dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Kolkata',
  }).format(new Date(value)) + ' IST';
}
