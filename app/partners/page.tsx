import type { Metadata } from 'next';
import Link from 'next/link';
import { joinPartnerWaitlist } from './actions';

export const metadata:Metadata = {
  title:'Brands & Agencies',
  description:'Join the CreoStats priority waitlist for early access to creator partnerships in India.',
  alternates:{canonical:'/partners'},
};

export default async function Partners({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const {status} = await searchParams;
  return <main className="shell narrow stack workspace-surface">
    <Link href="/">Back to CreoStats</Link>
    <h1>Brands &amp; Agencies</h1>
    <p>Join the priority waitlist for early access to creator partnership opportunities in India.</p>
    {status === 'joined' ? <p className="card" role="status">You’re on the waitlist. We’ll email you when early access opens.</p> :
      <form className="card stack" action={joinPartnerWaitlist}>
        {status === 'invalid' && <p role="alert">Enter a valid work email.</p>}
        {status === 'unavailable' && <p role="alert">We couldn’t save your request. Please try again later.</p>}
        <label>Work email<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
        <small>By joining, you agree to receive email about CreoStats partner early access.</small>
        <div><button className="button">Join the waitlist</button></div>
      </form>}
    <p>Ready to post a campaign? <Link href="/dashboard/sponsor">Hire a creator</Link>.</p>
  </main>;
}
