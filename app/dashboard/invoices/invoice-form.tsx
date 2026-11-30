'use client';

import Link from 'next/link';
import { useState } from 'react';
import { invoiceTotals } from '@/lib/invoice';

type Mode = 'commercial'|'gst'|'supply';
const money = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
const amount = (value:number) => money.format(value/100);

export function InvoiceForm({today}:{today:string}) {
  const [mode,setMode] = useState<Mode>('commercial');
  const [invoice,setInvoice] = useState<Record<string,string> | null>(null);
  const totals = invoice ? invoiceTotals(
    Math.round(Number(invoice.fee)*100),invoice.mode === 'gst' ? Number(invoice.gst) : 0,
    Number(invoice.tds),invoice.supply === 'interstate',
  ) : null;

  return <main className="shell narrow stack workspace-surface invoice-workspace">
    <div className="stack no-print">
      <Link href="/dashboard/sponsors">Back to Sponsors</Link><h1>Brand deal invoice</h1>
      <p>Enter the deal details to generate a printable invoice. PAN and invoice details stay in this browser session.</p>
      <form className="card stack" onSubmit={event=>{
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>;
        setInvoice({...data,mode});
      }}>
        <label>Document type<select value={mode} onChange={event=>setMode(event.target.value as Mode)}>
          <option value="commercial">Commercial invoice · GST unregistered</option>
          <option value="gst">GST Tax Invoice · registered taxable supply</option>
          <option value="supply">Bill of Supply · registered exempt or composition supply</option>
        </select></label>
        <div className="split"><label>Invoice number<input name="number" required maxLength={16} pattern="[A-Za-z0-9/\-]+" placeholder="INV-001"/></label>
          <label>Invoice date<input name="date" type="date" defaultValue={today} required/></label></div>
        <label>Creator or business name<input name="creator" required maxLength={100}/></label>
        <label>Billing address<textarea name="creatorAddress" required maxLength={300} rows={2}/></label>
        <label>Creator PAN (optional)<input name="pan" autoCapitalize="characters" maxLength={10} pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"/></label>
        {mode !== 'commercial' && <label>Creator GSTIN<input name="gstin" required maxLength={15} pattern="[A-Za-z0-9]{15}"/></label>}
        {mode === 'supply' && <label>Bill of Supply reason<select name="reason">
          <option value="Exempt supply">Exempt supply</option>
          <option value="Composition taxable person, not eligible to collect tax on supplies">Composition scheme</option>
        </select></label>}
        <label>Brand legal name<input name="brand" required maxLength={100}/></label>
        <label>Brand billing address<textarea name="brandAddress" required maxLength={300} rows={2}/></label>
        {mode !== 'commercial' && <label>Brand GSTIN (if registered)<input name="brandGstin" maxLength={15} pattern="[A-Za-z0-9]{15}"/></label>}
        <label>Service or deliverable<textarea name="description" required maxLength={500} rows={2}/></label>
        {mode !== 'commercial' && <label>SAC<input name="sac" required inputMode="numeric" pattern="[0-9]{4,8}" maxLength={8}/></label>}
        <label>Fee before tax (₹)<input name="fee" type="number" min="0.01" max="100000000" step="0.01" required/></label>
        {mode === 'gst' && <>
          <label>Place of supply (state and code)<input name="place" required maxLength={100}/></label>
          <div className="split">
            <label>Supply type<select name="supply"><option value="intrastate">Intra-state · CGST + SGST/UTGST</option><option value="interstate">Inter-state · IGST</option></select></label>
            <label>GST rate (%)<input name="gst" type="number" min="0.01" max="100" step="0.01" defaultValue="18" required/></label>
          </div>
          <label>State or UT tax label<select name="localTax"><option>SGST</option><option>UTGST</option></select></label>
        </>}
        <label>TDS rate confirmed by the brand (%)<input name="tds" type="number" min="0" max="100" step="0.01" defaultValue="0" required/></label>
        <p>Enter 10% if the brand confirms that rate applies. TDS is shown separately from the invoice total.</p>
        <label>Payment instructions (optional)<textarea name="payment" rows={2} maxLength={300}/></label>
        <div><button className="button">Generate invoice</button></div>
      </form>
    </div>
    {invoice && totals && <>
      <div className="row no-print"><button type="button" className="button" onClick={()=>window.print()}>Print or save as PDF</button></div>
      <article className="card stack invoice-document">
        <h2>{invoice.mode === 'gst' ? 'Tax Invoice' : invoice.mode === 'supply' ? 'Bill of Supply' : 'Commercial Invoice'}</h2>
        <div className="row between"><strong>{invoice.number}</strong><time dateTime={invoice.date}>{invoice.date}</time></div>
        {invoice.reason && <p>{invoice.reason}</p>}
        <div className="split">
          <section className="stack"><h3>From</h3><strong>{invoice.creator}</strong><p className="preserve">{invoice.creatorAddress}</p>
            {invoice.pan && <p>PAN {invoice.pan.toUpperCase()}</p>}{invoice.gstin && <p>GSTIN {invoice.gstin.toUpperCase()}</p>}</section>
          <section className="stack"><h3>Bill to</h3><strong>{invoice.brand}</strong><p className="preserve">{invoice.brandAddress}</p>
            {invoice.brandGstin && <p>GSTIN {invoice.brandGstin.toUpperCase()}</p>}</section>
        </div>
        {invoice.place && <p>Place of supply {invoice.place}</p>}
        <section className="stack"><h3>Services</h3><p className="preserve">{invoice.description}</p>{invoice.sac && <p>SAC {invoice.sac}</p>}</section>
        <dl className="invoice-totals">
          <div><dt>Service fee</dt><dd>{amount(totals.basePaise)}</dd></div>
          {invoice.mode === 'gst' && (invoice.supply === 'interstate'
            ? <div><dt>IGST ({invoice.gst}%)</dt><dd>{amount(totals.igst)}</dd></div>
            : <>
              <div><dt>CGST ({Number(invoice.gst)/2}%)</dt><dd>{amount(totals.cgst)}</dd></div>
              <div><dt>{invoice.localTax} ({Number(invoice.gst)/2}%)</dt><dd>{amount(totals.sgst)}</dd></div>
            </>)}
          <div><dt><strong>Invoice total</strong></dt><dd><strong>{amount(totals.gross)}</strong></dd></div>
          {totals.tds > 0 && <>
            <div><dt>Expected TDS ({invoice.tds}% of service fee)</dt><dd>−{amount(totals.tds)}</dd></div>
            <div><dt>Expected net payment</dt><dd>{amount(totals.net)}</dd></div>
          </>}
        </dl>
        {invoice.mode === 'commercial' && <p>Supplier is unregistered for GST. GST is not charged.</p>}
        {totals.tds > 0 && <p>The brand withholds TDS where applicable. Please share the TDS certificate.</p>}
        {invoice.mode === 'gst' && <p>Reverse charge applies only where required by the applicable rules.</p>}
        {invoice.payment && <section className="stack"><h3>Payment instructions</h3><p className="preserve">{invoice.payment}</p></section>}
        <p>Authorised signature __________________</p>
      </article>
    </>}
  </main>;
}
