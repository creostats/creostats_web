import type { Metadata } from 'next';
import { PolicyPage, SupportEmail } from '@/components/policy-page';
import { proPlans } from '@/lib/pro';

export const metadata:Metadata = {
  title:'Refund & Cancellation Policy',
  alternates:{canonical:'/legal/refunds'},
};

export default function RefundsPage() {
  return <PolicyPage title="Refund & Cancellation Policy">
    <section className="stack">
      <h2>CreoStats Pro</h2>
      <p><strong>CreoStats Pro plans at ₹{proPlans.monthly.price} per month or ₹{proPlans.yearly.price} per year are non-refundable once activated, except where a refund is required by applicable law.</strong></p>
      <p>Pro is paid one term at a time. You can stop using it at any time. No cancellation request is needed to stop future charges because renewal is manual. Access lasts until the paid term ends.</p>
    </section>
    <section className="stack">
      <h2>Payment problems and refund requests</h2>
      <p>If you were charged twice, paid the wrong amount, or your paid Pro plan or Connects did not appear, email <SupportEmail/>. Include your account email, purchase date, amount, and payment reference so we can review it. If a refund is approved, we’ll confirm the refund method and expected timing by email.</p>
    </section>
    <section className="stack">
      <h2>Creator storefront purchases</h2>
      <p>For a purchase paid directly to a creator or through their checkout provider, contact the creator about cancellation, fulfilment, or a refund.</p>
    </section>
  </PolicyPage>;
}
