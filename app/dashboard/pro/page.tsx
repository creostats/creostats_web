import Link from 'next/link';
import QRCode from 'qrcode';
import { PayuCheckoutForm } from '@/components/payu-checkout-form';
import { PayuOrderHistory } from '@/components/payu-order-history';
import { canUsePayu, payuConfig } from '@/lib/payu';
import { platformUpiPayee as payee } from '@/lib/platform-upi';
import { Clapperboard, ImageIcon, Sparkles, Store, Type } from 'lucide-react';
import { requireCreatorSession } from '@/lib/supabase';
import { proFeatures, proPlans, proYearlyComparison, proYearlySavings } from '@/lib/pro';
import { submitProPayment } from './actions';

const featureIcons = {store:Store,artwork:ImageIcon,type:Type,media:Clapperboard,motion:Sparkles};
const messages:Record<string,string> = {
  'payu-invalid':'Enter your first name and a 10-digit mobile number, then try again.',
  'payu-unavailable':'PayU checkout is temporarily unavailable. Please try again.',
  invalid:'Enter a 12-digit UPI transaction reference.',
  duplicate:'You already submitted that UTR. Check your requests below.',
  failed:'Your payment request could not be submitted. Keep your UTR and try again.',
  submitted:'Payment reference submitted. Pro activates after we verify your payment.',
};
const date = new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'});

export default async function ProCheckout({searchParams}:{searchParams:Promise<{plan?:string;status?:string}>}) {
  const {client,user} = await requireCreatorSession();
  const {plan,status} = await searchParams;
  const selected = plan === 'yearly' ? 'yearly' : 'monthly';
  const current = proPlans[selected];
  const [access,requests] = await Promise.all([
    client.from('creator_pro_access').select('expires_at').eq('owner_id',user.id).maybeSingle(),
    client.from('creator_pro_requests').select('id,plan,utr,status').eq('owner_id',user.id).order('created_at',{ascending:false}),
  ]);
  const payu = canUsePayu(user.email) ? payuConfig() : null;
  const available = !payu && Boolean(payee) && !requests.error && !access.error;
  const payment = 'upi://pay?'+new URLSearchParams({
    pa:payee,pn:'CreoStats',am:current.price.toFixed(2),cu:'INR',tn:'CreoStats Pro '+selected,
  }).toString().replaceAll('+','%20');
  const qr = available ? await QRCode.toDataURL(payment,{width:200,margin:2}) : null;
  return <main className="shell stack workspace-surface pro-workspace">
    <Link className="pro-back" href="/dashboard">Creator workspace</Link>
    <header className="pro-hero">
      <span className="pro-hero-mark"><Sparkles size={25} aria-hidden="true"/></span>
      <h1>CreoStats <em>Pro</em></h1>
      <p>Customize your creator site, bring it to life, and sell more from your store.</p>
      {access.data && <p className="pro-access">{access.data.expires_at ? 'Pro is active through '+date.format(new Date(access.data.expires_at))+'.' : 'Pro is active on your account.'}</p>}
    </header>
    <section className="stack" aria-labelledby="pro-features">
      <h2 id="pro-features">Everything in Free, plus</h2>
      <ul className="pro-feature-list">
        {proFeatures.map(feature=>{
          const Icon = featureIcons[feature.id];
          return <li className="pro-feature" data-feature={feature.id} key={feature.id}>
            <span className="pro-feature-icon"><Icon size={22} aria-hidden="true"/></span>
            <div><h3>{feature.name}</h3><p>{feature.description}</p></div>
          </li>;
        })}
      </ul>
    </section>
    <section className="stack" aria-labelledby="pro-billing">
      <h2 id="pro-billing">Choose your plan</h2>
      <nav className="pro-billing-options" aria-label="Billing period">
        <Link className="pro-plan" href="/dashboard/pro?plan=monthly" aria-current={selected === 'monthly' ? 'page' : undefined}>
          <span className="pro-plan-label">Monthly</span>
          <span className="pro-plan-price"><strong>₹{proPlans.monthly.price}</strong> / month</span>
        </Link>
        <Link className="pro-plan" href="/dashboard/pro?plan=yearly" aria-current={selected === 'yearly' ? 'page' : undefined}>
          <span className="pro-plan-label">Yearly <span className="pro-savings">Save {proYearlySavings}%</span></span>
          <small><s>₹{proYearlyComparison.toLocaleString('en-IN')}</s> for 12 monthly payments</small>
          <span className="pro-plan-price"><strong>₹{proPlans.yearly.price}</strong> / year</span>
        </Link>
      </nav>
    </section>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    {payu ? <section className="card stack pro-checkout">
      <h2>Pay {new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(current.price)} for one {current.period}</h2>
      <p>Pay once using PayU. Pro activates after PayU confirms the payment. Renewal is manual.</p>
      <PayuCheckoutForm kind={selected} test={payu.mode === 'test'}/>
    </section> : available ? <section className="card stack pro-checkout">
      <h2>Pay ₹{current.price} for one {current.period}</h2>
      <p>Pay once via UPI, then submit your UTR for verification. Renewal is manual.</p>
      <p>UPI ID <strong>{payee}</strong></p>
      {qr && <img src={qr} width={200} height={200} alt="Scan this QR code in your UPI app"/>}
      <div><a className="button" href={payment}>Pay ₹{current.price} via UPI</a></div>
      <form className="stack" action={submitProPayment}>
        <input type="hidden" name="plan" value={selected}/>
        <label>12-digit UTR<input name="utr" inputMode="numeric" pattern="[0-9]{12}" maxLength={12} required/></label>
        <div><button className="button secondary">Submit payment reference</button></div>
      </form>
    </section> : <p className="card" role={payee ? 'alert' : 'status'}>{payee ? 'Pro checkout is temporarily unavailable. Please try again later.' : 'UPI payments are not enabled yet.'}</p>}
    <PayuOrderHistory client={client} owner={user.id} product="pro"/>
    {!!requests.data?.length && <section className="card stack">
      <h2>Payment requests</h2>
      <ul>{requests.data.map(request=><li key={request.id}>{request.plan === 'yearly' ? 'Yearly' : 'Monthly'} · {request.utr} · {request.status}</li>)}</ul>
    </section>}
  </main>;
}
