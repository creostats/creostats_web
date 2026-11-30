'use client';

import { useState } from 'react';
import { sponsorMaxInteger, sponsorMinimumBudget, sponsorMoney } from '@/lib/sponsor';

export function ProjectTermsFields() {
  const [paid,setPaid] = useState(true);
  const [amount,setAmount] = useState('');
  const [count,setCount] = useState('1');
  const budget = Number(amount);
  const creators = Number(count);
  const hasTotal = paid && Number.isInteger(budget) && budget >= sponsorMinimumBudget && budget <= sponsorMaxInteger
    && Number.isInteger(creators) && creators >= 1 && creators <= sponsorMaxInteger;

  return <>
    <div className="split">
      <label>Deal type<select name="deal_type" onChange={event=>setPaid(event.target.value === 'paid')}>
        <option value="paid">Paid</option><option value="barter">Barter</option>
      </select></label>
      <label>How many creators do you need?
        <input name="creators_needed" type="number" min={1} max={sponsorMaxInteger} step={1} required value={count} onChange={event=>setCount(event.target.value)}/>
      </label>
    </div>
    {paid ? <label>Pay per creator (INR)
      <input name="amount_per_creator" type="number" min={sponsorMinimumBudget} max={sponsorMaxInteger} step={1} required placeholder="500" value={amount} onChange={event=>setAmount(event.target.value)}/>
      <small>Minimum {sponsorMoney(sponsorMinimumBudget)} per creator. You can offer more than {sponsorMoney(1000)}.</small>
    </label> : <label>Barter offer per creator<input name="barter_offer" maxLength={80} required placeholder="Describe the product or service each creator receives"/></label>}
    {hasTotal && <p>Total creator budget <strong>{sponsorMoney(BigInt(budget) * BigInt(creators))}</strong></p>}
  </>;
}
