import Link from 'next/link';
import type { ReactNode } from 'react';

export const policyLinks = [
  { href: '/legal/privacy', label: 'Privacy Policy' },
  { href: '/legal/terms', label: 'Terms & Conditions' },
  { href: '/legal/refunds', label: 'Refund & Cancellation Policy' },
  { href: '/legal/contact', label: 'Contact Us' },
] as const;

export const supportEmail = 'teamcreostats@gmail.com';

export function SupportEmail() {
  return <a href={'mailto:' + supportEmail}>{supportEmail}</a>;
}

export function PolicyPage({title,children}:{title:string;children:ReactNode}) {
  return <main className="shell narrow policy-page">
    <article className="card stack">
      <Link href="/">Back to CreoStats</Link>
      <h1>{title}</h1>
      {children}
    </article>
  </main>;
}
