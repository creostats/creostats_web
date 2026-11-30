export function invoiceTotals(basePaise:number,gstPercent:number,tdsPercent:number,interstate:boolean) {
  const gst = Math.round(basePaise * gstPercent / 100);
  const cgst = interstate ? 0 : Math.round(gst / 2);
  const sgst = interstate ? 0 : gst - cgst;
  const igst = interstate ? gst : 0;
  const tds = Math.round(basePaise * tdsPercent / 100);
  return {basePaise,cgst,sgst,igst,gross:basePaise+gst,tds,net:basePaise+gst-tds};
}
