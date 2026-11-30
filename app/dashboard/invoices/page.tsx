import { requireCreatorSession } from '@/lib/supabase';
import { InvoiceForm } from './invoice-form';

export default async function Invoices() {
  await requireCreatorSession();
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  return <InvoiceForm today={today}/>;
}
