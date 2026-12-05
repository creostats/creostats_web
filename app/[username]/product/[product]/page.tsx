import { notFound } from 'next/navigation';
import Link from 'next/link';
import QRCode from 'qrcode';
import { WhatsAppNumberFields } from '@/components/whatsapp-number-fields';
import { StorePaymentNotice, PaymentPolicyCheckbox, UpiPaymentGate } from '@/components/store-payment-policy';
import { reportProduct, submitOrder } from '@/app/store-order-actions';
import { fulfillmentKind, fulfillmentKinds, formatStoreTime } from '@/lib/store';
import { ProductArtwork } from '@/components/product-artwork';
import { loadSite } from '@/lib/public-site';
import { db } from '@/lib/supabase';
import { checkoutDetails, isWhatsAppProduct, paymentLink, whatsappNumber, productSlug, productTypes, rupeeAmount } from '@/lib/store';

export default async function Product({params,searchParams}:{params:Promise<{username:string;product:string}>;searchParams:Promise<{order?:string;report?:string}>}) {
  const {username,product} = await params;
  const site = await loadSite(username);
  if (!site || !productSlug.safeParse(product).success) notFound();
  const client = await db();
  const {data,error} = await client.from('external_products').select('name,description,product_type,whatsapp_number,checkout_url,checkout_mode,upi_id,upi_payee,price_paise,icon_path,cover_path').eq('username',username).eq('slug',product).eq('published',true).maybeSingle();
  if (error) throw new Error('Product could not load.');
  const checkout = checkoutDetails.safeParse(data);
  if (!data || !checkout.success) notFound();
  const details = checkout.data;
  const listing = details.checkout_mode === 'upi' ? await client.rpc('store_listing_kind',{handle:username,listing:product}) : null;
  const managed = fulfillmentKind.safeParse(listing?.data?.kind).data;
  const acceptsOrder = Boolean(managed) || data.product_type === 'ebook' || data.product_type === 'pdf';
  const scheduled = managed === 'call' || managed === 'webinar';
  const slots: string[] = scheduled ? listing?.data?.schedule ?? [] : [];
  const unavailable = scheduled && !slots.length;
  const {order,report} = await searchParams;
  const contact = isWhatsAppProduct(data.product_type) ? whatsappNumber.safeParse(data.whatsapp_number).data : undefined;
  const whatsapp = contact ? 'https://wa.me/'+contact+'?text='+encodeURIComponent(
    'Hi! I purchased '+data.name+' on CreoStats. My payment reference is: '
  ) : null;
  const target = details.checkout_mode === 'upi' ? paymentLink(details,data.name) : `/${username}/product/${product}/checkout`;
  const upiQr = details.checkout_mode === 'upi' && !unavailable ? await QRCode.toDataURL(target,{width:200,margin:2}) : null;
  await client.rpc('record_external_product_event',{site_name:username,product_slug:product,event_kind:'product_view'});
  return <main className="shell narrow"><article className="card stack">
    <Link href={'/'+username+'/store/browse'}>Back to {site.name} store</Link>
    {(data.cover_path || data.icon_path) && <ProductArtwork kind={data.product_type} icon={data.icon_path} cover={data.cover_path}/>}
    <p className="eyebrow">{managed ? fulfillmentKinds[managed] : productTypes[data.product_type as keyof typeof productTypes] ?? productTypes.other}</p><h1>{data.name}</h1>
    <p className="preserve">{data.description}</p>
    {unavailable && <p>No times are available.</p>}
    {!unavailable && details.checkout_mode === 'upi' && <UpiPaymentGate>
      <p>UPI ID <strong>{details.upi_id}</strong></p>
      {upiQr && <img src={upiQr} alt="Scan with a UPI app to pay" width={200} height={200}/>}
      <div><a className="button" href={target} rel="noreferrer">Pay ₹{rupeeAmount(details.price_paise)} via UPI</a></div>
    </UpiPaymentGate>}
    {details.checkout_mode === 'free' && <div><a className="button" href={target}>Open free resource</a></div>}
    {details.checkout_mode === 'external' && <form action={target} method="post" className="stack">
      <StorePaymentNotice/>
      <PaymentPolicyCheckbox/>
      <div><button className="button">
        {data.product_type === 'consultation' && new URL(details.checkout_url).hostname === 'calendly.com' ? 'Book a session'
          : data.product_type === 'membership' ? 'View subscription' : 'Continue to checkout'}
      </button></div>
    </form>}
    {acceptsOrder && !unavailable && details.checkout_mode === 'upi' && <form className="stack" action={submitOrder.bind(null,username,product,details.price_paise)}>
      <h2>Submit payment</h2>
      {order && <p role="alert">{order === 'policy' ? 'Accept the payment policies before submitting your reference.' : order === 'invalid' ? 'Enter a WhatsApp number with its country code and a 12-digit UTR.' : 'The order could not be submitted. Check if you already used this UTR or the listing changed.'}</p>}
      {scheduled && <label>{managed === 'call' ? 'Choose your time' : 'Workshop time'}<select name="slot" required>
        {slots.map(slot=><option value={slot} key={slot}>{formatStoreTime(slot)}</option>)}
      </select></label>}
      <WhatsAppNumberFields legend="WhatsApp number" required/>
      <small>The creator can send your delivery link to this WhatsApp number after confirming payment.</small>
      <label>12-digit UTR<input name="utr" required inputMode="numeric" pattern="[0-9]{12}" maxLength={12}/></label>
      {managed === 'request'
        ? <label>Your request<textarea name="request" required maxLength={1500}/></label>
        : <input name="request" type="hidden" value=""/>}
      <PaymentPolicyCheckbox/>
      <div><button className="button">Submit payment reference</button></div>
    </form>}
    {!managed && whatsapp && <>
      <p>After paying, message the creator with your payment reference. They’ll confirm it and arrange your consultation or send the private invite.</p>
      <div><a className="button secondary" href={whatsapp} rel="noopener noreferrer">Message on WhatsApp after payment</a></div>
    </>}
    <section id="product-report" className="stack">
      <details open={report ? true : undefined}>
        <summary>Report this product</summary>
        {report === 'sent' ? <p role="status">Report sent to CreoStats for review.</p> : <form className="stack" action={reportProduct.bind(null,username,product)}>
          {report && <p role="alert">{report === 'invalid' ? 'Describe the issue in at least 10 characters.' : 'Could not submit the report. Try again later.'}</p>}
          <label>What happened?<textarea name="details" required minLength={10} maxLength={1000} rows={3}/></label>
          <small>Describe the suspected fraud. Leave out payment credentials and bank details.</small>
          <div><button className="button secondary">Submit report</button></div>
        </form>}
      </details>
    </section>
  </article></main>;
}
