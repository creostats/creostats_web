'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';

export function StorePaymentNotice() {
  return <>
    <p>You are paying the creator directly. The creator is responsible for delivering your purchase and handling payment or delivery questions. CreoStats provides the storefront and reporting tools.</p>
    <p><Link href="/legal/terms" target="_blank">Terms &amp; Conditions</Link> · <Link href="/legal/privacy" target="_blank">Privacy Policy</Link></p>
  </>;
}

export function PaymentPolicyCheckbox({onChange}:{onChange?:(checked:boolean)=>void}) {
  return <label className="check">
    <input type="checkbox" name="accept_payment_policy" required onChange={event=>onChange?.(event.target.checked)}/>
    I accept the policies and understand the creator handles delivery.
  </label>;
}

export function UpiPaymentGate({children}:{children:ReactNode}) {
  const [accepted,setAccepted] = useState(false);
  return <section className="stack">
    <StorePaymentNotice/>
    <PaymentPolicyCheckbox onChange={setAccepted}/>
    {accepted && children}
  </section>;
}
