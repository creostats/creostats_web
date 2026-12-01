import type { Metadata } from 'next';
import { PolicyPage, SupportEmail } from '@/components/policy-page';

export const metadata:Metadata = {
  title:'Contact Us',
  alternates:{canonical:'/legal/contact'},
};

export default function ContactPage() {
  return <PolicyPage title="Contact Us">
    <p>Email the CreoStats team at <SupportEmail/> for account help, payment questions, privacy requests, or feedback.</p>
    <section className="stack">
      <h2>Business location</h2>
      <p>CreoStats<br/>Varanasi, Uttar Pradesh, India</p>
    </section>
    <p>For a payment issue, include the date, amount, and transaction reference. Keep passwords, verification codes, and full bank details private.</p>
  </PolicyPage>;
}
