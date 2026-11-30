import type { Metadata } from 'next';
import Link from 'next/link';
import { joinPartnerWaitlist } from './actions';

export const metadata:Metadata = {
  title:'Brands & Investors',
  description:'Join the CreoStats priority waitlist for early access to creator partnerships in India.',
  alternates:{canonical:'/partners'},
};

export default async function Partners({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const {status} = await searchParams;
  return <main className="shell narrow stack workspace-surface">
    <Link href="/">Back to CreoStats</Link>
    <h1>Brands &amp; Investors</h1>
    <p>Join the priority waitlist for early access to creator partnership opportunities in India.</p>
    {status === 'joined' ? <p className="card" role="status">You’re on the waitlist. We’ll email you when early access opens.</p> :
      <form className="card stack" action={joinPartnerWaitlist}>
        {status === 'invalid' && <p role="alert">Choose your role and enter a valid email.</p>}
        {status === 'unavailable' && <p role="alert">We couldn’t save your request. Please try again later.</p>}
        <label>I’m joining as
          <select name="role" defaultValue="brand"><option value="brand">Brand or agency</option><option value="investor">Investor</option></select>
        </label>
        <label>Work email<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
        <small>By joining, you agree to receive email about CreoStats partner early access.</small>
        <div><button className="button">Join the waitlist</button></div>
      </form>}
    <p>Ready to post a campaign? <Link href="/dashboard/sponsor">Hire a creator</Link>.</p>
  </main>;
}
