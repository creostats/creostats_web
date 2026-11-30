const whatsappDialCodes = [
  ['91','India'],
  ['61','Australia'],
  ['880','Bangladesh'],
  ['55','Brazil'],
  ['33','France'],
  ['49','Germany'],
  ['62','Indonesia'],
  ['81','Japan'],
  ['60','Malaysia'],
  ['977','Nepal'],
  ['64','New Zealand'],
  ['92','Pakistan'],
  ['63','Philippines'],
  ['966','Saudi Arabia'],
  ['65','Singapore'],
  ['27','South Africa'],
  ['94','Sri Lanka'],
  ['971','United Arab Emirates'],
  ['44','United Kingdom'],
  ['1','United States, Canada and other +1 regions'],
];

export function WhatsAppNumberFields({legend,savedNumber='',required=false}:{legend:string;savedNumber?:string;required?:boolean}) {
  const dialCode = savedNumber
    ? whatsappDialCodes.find(([code])=>savedNumber.startsWith(code))?.[0] ?? ''
    : '91';
  return <fieldset className="split">
      <legend>{legend}</legend>
      <label>Country code
        <select name="whatsapp_dial_code" defaultValue={dialCode}>
          {whatsappDialCodes.map(([code,country])=><option key={code} value={code}>{country} (+{code})</option>)}
          <option value="">Other (enter full international number)</option>
        </select>
      </label>
      <label>Phone number
        <input name="whatsapp_number" type="tel" inputMode="numeric" required={required} pattern="[0-9]+" autoComplete={required ? "tel-national" : undefined} maxLength={15} placeholder="Digits only" defaultValue={savedNumber.slice(dialCode.length)}/>
      </label>
    </fieldset>;
}
