import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPage, SupportEmail } from '@/components/policy-page';
import { proPlans } from '@/lib/pro';

export const metadata:Metadata = {
  title:'Terms & Conditions',
  alternates:{canonical:'/legal/terms'},
};

export default function TermsPage() {
  return <PolicyPage title="Terms & Conditions">
    <p>These terms apply when you use CreoStats to publish a creator website, list products, or participate in sponsorships.</p>
    <section className="stack">
      <h2>Accounts and content</h2>
      <p>Provide accurate account information and keep your sign-in details secure. Publish only content you have the right to use. You give CreoStats permission to host and display the content you publish for the purpose of operating the service.</p>
      <p>Do not use CreoStats to impersonate others, infringe rights, distribute unlawful content, or interfere with other accounts or the service. We may restrict access or remove content to address abuse or comply with applicable law.</p>
    </section>
    <section className="stack">
      <h2>CreoStats purchases</h2>
      <p>CreoStats Pro costs ₹{proPlans.monthly.price} for one month or ₹{proPlans.yearly.price} for one year. Each payment covers the selected term and renewal is manual. Pitches are credits used to apply for eligible sponsorship opportunities. See the <Link href="/legal/refunds">Refund &amp; Cancellation Policy</Link> for purchase terms.</p>
    </section>
    <section className="stack">
      <h2>Creator stores and sponsorships</h2>
      <p>When you buy from a creator’s storefront, you pay the creator directly or through their checkout provider. The creator is responsible for delivery, fulfilment, buyer support, and resolving issues with their sale. You can report suspected fraud from the product page. CreoStats may block listings after review. Your rights under applicable law still apply.</p>
      <p>Creators manage their own storefront prices, payments, and fulfilment. Creators and sponsors are responsible for the agreements they make with one another. Contact the relevant creator or sponsor with questions about those transactions or agreements.</p>
    </section>
    <p>For questions about these terms, email <SupportEmail/>.</p>
  </PolicyPage>;
}
