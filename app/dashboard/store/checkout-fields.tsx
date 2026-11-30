'use client';

import { useState } from 'react';
import { rupeeAmount } from '@/lib/store';

type Mode = 'free' | 'upi' | 'external';
export type StoreCheckout = {
  checkout_mode: Mode;
  checkout_url: string | null;
  upi_id: string | null;
  upi_payee: string | null;
  price_paise: number | null;
};

export function CheckoutFields({product}:{product?:StoreCheckout}) {
  const [mode,setMode] = useState<Mode>(product?.checkout_mode ?? 'free');
  return <>
    <label>Listing type<select name="checkout_mode" value={mode} onChange={event=>setMode(event.target.value as Mode)}>
      <option value="free">Free resource</option>
      <option value="upi">Paid with UPI</option>
      <option value="external">External checkout</option>
    </select></label>
    {mode === 'upi' ? <>
      <label>UPI ID<input name="upi_id" placeholder="yourname@bank" maxLength={120} required defaultValue={product?.upi_id ?? ''}/></label>
      <label>UPI payee name<input name="upi_payee" maxLength={80} required defaultValue={product?.upi_payee ?? ''}/></label>
      <label>Price in rupees<input name="price_rupees" type="number" min="0.01" max="100000" step="0.01" required
        defaultValue={product?.price_paise == null ? '' : rupeeAmount(product.price_paise)}/></label>
      <p>Payments go directly to your UPI ID. Confirm the payment in your own account before delivering the product.</p>
    </> : <label key={mode}>{mode === 'free' ? 'Free resource link' : 'External checkout link'}
      <input name="checkout_url" type="url" maxLength={500} placeholder="https://" required
        defaultValue={mode === product?.checkout_mode ? product.checkout_url ?? '' : ''}/>
    </label>}
  </>;
}
