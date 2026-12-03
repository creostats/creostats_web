import Link from 'next/link';
import QRCode from 'qrcode';
import { PayuCheckoutForm } from '@/components/payu-checkout-form';
import { PayuOrderHistory } from '@/components/payu-order-history';
import { canUsePayu, payuConfig } from '@/lib/payu';
import { z } from 'zod';
import { platformUpiPayee } from '@/lib/platform-upi';
import { requireCreatorSession } from '@/lib/supabase';
import { campaignConnectTiers, connectPack, sponsorMoney } from '@/lib/sponsor';
import { submitConnectPurchase } from './actions';

const messages:Record<string,string> = {
  'payu-invalid':'Enter your first name and a 10-digit mobile number, then try again.',
  'payu-unavailable':'PayU checkout is temporarily unavailable. Please try again.',
  invalid:'Choose a valid pack count and enter the 12-digit UPI transaction reference.',
  duplicate:'You have already submitted that payment reference.',
  failed:'Your request could not be saved. Keep your UTR and try again.',
  submitted:'Payment reference submitted. The Pitches will be added after verification.',
};

export default async function BuyPitches({searchParams}:{searchParams:Promise<{packs?:string;status?:string}>}) {
  const {client,user} = await requireCreatorSession();
  const {packs,status} = await searchParams;
  const quantity = z.coerce.number().int().min(1).max(connectPack.maxPacks).safeParse(packs).data ?? 1;
  const amount = quantity * connectPack.priceInr;
  const connects = quantity * connectPack.connects;
  const [wallet,requests] = await Promise.all([
    client.rpc('creator_connect_wallet').maybeSingle<{monthly:number;purchased:number}>(),
    client.from('creator_connect_purchase_requests').select('id,pack_count,utr,status')
      .eq('owner_id',user.id).order('created_at',{ascending:false}),
  ]);
  const payu = canUsePayu(user.email) ? payuConfig() : null;
  const available = !payu && Boolean(platformUpiPayee) && !wallet.error && !requests.error;
  const payment = 'upi://pay?'+new URLSearchParams({
    pa:platformUpiPayee,pn:'CreoStats',am:amount.toFixed(2),cu:'INR',tn:'CreoStats '+connects+' Pitches',
  }).toString().replaceAll('+','%20');
  const qr = available ? await QRCode.toDataURL(payment,{width:200,margin:2}) : null;
  return <main className="shell narrow stack workspace-surface">
    <Link href="/dashboard/sponsors">Sponsorship campaigns</Link>
    <h1>Buy Pitches</h1>
    <p>{connectPack.connects} Pitches for {sponsorMoney(connectPack.priceInr)}. Purchased Pitches carry over each month.</p>
    {wallet.data && <p><strong>{wallet.data.monthly} monthly</strong> + <strong>{wallet.data.purchased} purchased</strong> Pitches available</p>}
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    {(payu || available) && <section className="card stack" aria-label="Choose Pitches quantity">
      <form action="/dashboard/sponsors/pitches" className="row">
        <label>Packs<input name="packs" type="number" min={1} max={connectPack.maxPacks} step={1} defaultValue={quantity} required/></label>
        <button className="button secondary">Update total</button>
      </form>
    </section>}
    {payu ? <section className="card stack">
      <h2>{connects} Pitches for {sponsorMoney(amount)}</h2>
      <p>Pay using PayU. Pitches are added after PayU confirms the payment.</p>
      <PayuCheckoutForm kind="pitches" packs={quantity} test={payu.mode === 'test'}/>
    </section> : available ? <section className="card stack" aria-labelledby="connects-payment">
      <h2 id="connects-payment">{connects} Pitches for {sponsorMoney(amount)}</h2>
      <p>Pay via UPI and submit the transaction reference for manual verification.</p>
      <p>UPI ID <strong>{platformUpiPayee}</strong></p>
      {qr && <img src={qr} width={200} height={200} alt="Scan this QR code in your UPI app"/>}
      <div><a className="button" href={payment}>Pay {sponsorMoney(amount)} via UPI</a></div>
      <form className="stack" action={submitConnectPurchase}>
        <input type="hidden" name="packs" value={quantity}/>
        <label>12-digit UTR<input name="utr" inputMode="numeric" pattern="[0-9]{12}" maxLength={12} required/></label>
        <div><button className="button secondary">Submit payment reference</button></div>
      </form>
    </section> : <p className="card" role={platformUpiPayee ? 'alert' : 'status'}>{platformUpiPayee ? 'Pitches checkout is temporarily unavailable.' : 'UPI payments are not enabled yet.'}</p>}
    <PayuOrderHistory client={client} owner={user.id} product="pitches"/>
    {!!requests.data?.length && <section className="card stack">
      <h2>Purchase requests</h2>
      <ul>{requests.data.map(request=><li key={request.id}>{request.pack_count * connectPack.connects} Pitches · UTR {request.utr} · {request.status}</li>)}</ul>
    </section>}
    <section className="card stack">
      <h2>Pitches per application</h2>
      <ul>{campaignConnectTiers.map(tier=><li key={tier.min}>
        {tier.max === null ? 'Above '+sponsorMoney(tier.min - 1) : sponsorMoney(tier.min)+' to '+sponsorMoney(tier.max)} per creator · {tier.cost} Pitches
      </li>)}</ul>
      <p>Barter and listings with older, unstructured budgets cost 2 Pitches.</p>
    </section>
  </main>;
}
