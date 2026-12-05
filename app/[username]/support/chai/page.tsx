import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { z } from 'zod';
import { creatorFeaturedCards, defaultChaiAmount, usernameSchema } from '@/lib/site';
import { loadSite } from '@/lib/public-site';
import { db } from '@/lib/supabase';

const messages:Record<string,string> = {
  sent:'Note sent for the creator to review.',
  duplicate:'That payment reference has already been submitted.',
  invalid:'Enter your name, note, and 12-digit UPI reference.',
  failed:'The note could not be submitted. Try again shortly.',
};

async function submitChai(username:string, cardKey:string|undefined, form:FormData) {
  'use server';
  if (!usernameSchema.safeParse(username).success) redirect('/');
  const path = `/${username}/support/chai`;
  const query = new URLSearchParams(cardKey === undefined ? {} : {card:cardKey});
  const note = z.object({
    reference:z.string().trim().regex(/^\d{12}$/),
    sender:z.string().trim().min(1).max(60),
    note:z.string().trim().min(1).max(300),
  }).safeParse(Object.fromEntries(form));
  if (!note.success) {
    query.set('status','invalid');
    redirect(path+'?'+query);
  }
  const client = await db();
  const {error} = await client.rpc('submit_chai_tip',{handle:username,...note.data});
  query.set('status',error ? error.code === '23505' ? 'duplicate' : 'failed' : 'sent');
  redirect(path+'?'+query);
}

export default async function Chai({params,searchParams}:{params:Promise<{username:string}>;searchParams:Promise<{status?:string;card?:string}>}) {
  const {username} = await params;
  const {status,card:cardKey} = await searchParams;
  const site = await loadSite(username);
  if (!site) notFound();
  const support = creatorFeaturedCards(site).find((card,index)=>
    card.kind === 'support' && card.upiId && card.upiPayee &&
    (cardKey === undefined || cardKey === (card.id ?? String(index))));
  if (!support?.upiId || !support.upiPayee) notFound();
  const amount = support.chaiAmount ?? defaultChaiAmount;
  const price = '₹' + amount.toLocaleString('en-IN');
  const title = support.title || `Buy ${site.name} a treat`;
  const upi = 'upi://pay?' + new URLSearchParams({pa:support.upiId,pn:support.upiPayee,am:amount.toFixed(2),cu:'INR',tn:title.slice(0,80)}).toString().replaceAll('+','%20');
  const qr = await QRCode.toDataURL(upi,{width:200,margin:2});
  return <main className="shell narrow stack public-creator-page">
    <Link href={'/'+username}>Back to {site.name}</Link>
    <article className="card stack">
      <h1>{title}</h1><p>Send {price} directly to the creator, then leave a public note.</p>
      <div><a className="button" href={upi}>Pay {price} via UPI</a></div>
      <img src={qr} width={200} height={200} alt={`Scan with a UPI app to send ${price}`}/>
      <p>UPI ID <strong>{support.upiId}</strong></p>
    </article>
    <article className="card stack">
      <h2>Leave a treat note</h2>
      <p>Your name and note appear after the creator checks your payment and approves the note.</p>
      {status && messages[status] && <p role="status">{messages[status]}</p>}
      {status !== 'sent' && <form className="stack" action={submitChai.bind(null,username,cardKey)}>
        <label>Name<input name="sender" maxLength={60} required/></label>
        <label>12-digit UPI reference or UTR<input name="reference" inputMode="numeric" pattern="[0-9]{12}" maxLength={12} required/></label>
        <label>Public note<textarea name="note" rows={3} maxLength={300} required/></label>
        <div><button className="button">Submit note</button></div>
      </form>}
    </article>
  </main>;
}
