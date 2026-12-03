export function PayuCheckoutForm({kind,packs,test}:{kind:'monthly'|'yearly'|'pitches';packs?:number;test:boolean}) {
  return <form method="post" action="/dashboard/payment/start" className="stack">
    <input type="hidden" name="kind" value={kind}/>
    {packs !== undefined && <input type="hidden" name="packs" value={packs}/>}
    <label>First name<input name="firstname" autoComplete="given-name" maxLength={60} required/></label>
    <label>Mobile number<input type="tel" name="phone" autoComplete="tel-national" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} required/></label>
    {test && <p>Test checkout uses PayU test data and does not add Pro access or Pitches.</p>}
    <div><button className="button">Continue to PayU</button></div>
  </form>;
}
