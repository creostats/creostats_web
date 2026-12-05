import type { Metadata } from 'next';
import { PolicyPage, SupportEmail } from '@/components/policy-page';

export const metadata:Metadata = {
  title:'Privacy Policy',
  alternates:{canonical:'/legal/privacy'},
};

export default function PrivacyPage() {
  return <PolicyPage title="Privacy Policy">
    <p>This policy explains how CreoStats handles information when you use creostats.com.</p>
    <section className="stack">
      <h2>Information we collect</h2>
      <p>We collect the email you use to register, account and verification records, and the information you choose to add to your profile, store, sponsorship requests, applications, or support messages. When you submit a UPI payment reference for a purchase from CreoStats, we use that reference and the associated purchase details to verify the payment.</p>
      <p>For creator store orders submitted through CreoStats, we process the payment reference, WhatsApp number, and any order details you provide. The seller uses these details to review payment and arrange delivery. We also collect the product and the details you submit when reporting suspected fraud, so we can investigate and act on the report.</p>
      <p>We record usage information such as page visits and link clicks. Cookies support sign-in and session management. We use analytics tools on selected public pages to understand how visitors use CreoStats.</p>
    </section>
    <section className="stack">
      <h2>How we use and share information</h2>
      <p>We use this information to run accounts and creator pages, verify payments, facilitate creator and sponsor interactions, respond to requests, maintain security, and improve the service. We use service providers for hosting, account authentication, email delivery, and analytics. We may disclose information where required by law.</p>
      <p>Information you publish to a creator page is public. If you participate in a sponsorship, we share the details needed for that workflow with the relevant participants. Creator storefronts may send you to an external checkout provider, which handles information under its own privacy policy.</p>
    </section>
    <section className="stack">
      <h2>Retention and requests</h2>
      <p>We retain information as needed to provide the service, resolve disputes, and meet applicable legal and accounting obligations. You can edit your profile in your workspace or email <SupportEmail/> to request access, correction, or deletion of your information.</p>
    </section>
  </PolicyPage>;
}
