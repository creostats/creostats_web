import { notFound } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/supabase';
import { formatStoreTime, privateDeliveryUrl } from '@/lib/store';

export const metadata = {robots:{index:false,follow:false},referrer:'no-referrer' as const};

export default async function StoreReceipt({params}:{params:Promise<{token:string}>}) {
  const {token} = await params;
  if (!z.uuid().safeParse(token).success) notFound();
  const client = await db();
  const {data,error} = await client.rpc('read_store_receipt',{receipt:token}).maybeSingle<{name:string;status:string;delivery_url:string|null;reply:string|null;starts_at:string|null;duration_minutes:number|null}>();
  if (error) throw new Error('Your receipt could not load.');
  if (!data) notFound();
  const delivery = privateDeliveryUrl.safeParse(data.delivery_url);
  const start = data.status === 'approved' && data.starts_at ? new Date(data.starts_at) : null;
  const end = start && data.duration_minutes ? new Date(start.getTime()+data.duration_minutes*60_000) : null;
  const calendarDate = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g,'');
  const calendar = start && end ? [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CreoStats//Store//EN','BEGIN:VEVENT',
    'UID:'+token+'@linkcreova','DTSTAMP:'+calendarDate(new Date()),
    'DTSTART:'+calendarDate(start),'DTEND:'+calendarDate(end),'SUMMARY:CreoStats session',
    'BEGIN:VALARM','TRIGGER:-PT1H','ACTION:DISPLAY','DESCRIPTION:CreoStats session starts in one hour',
    'END:VALARM','END:VEVENT','END:VCALENDAR','',
  ].join('\r\n') : null;
  const replyLink = privateDeliveryUrl.safeParse(data.reply);
  return <main className="shell narrow"><article className="card stack">
    <h1>{data.name}</h1>
    {data.status === 'pending' && <p>Payment submitted. Save this private receipt link and return after the creator confirms your payment.</p>}
    {data.status === 'rejected' && <p>The creator couldn’t confirm this payment. Check the payment reference and contact the creator.</p>}
    {data.status === 'approved' && <>
      <p>Payment approved.</p>
      {delivery.success && <div><a className="button" href={delivery.data} rel="noreferrer">Open purchase</a></div>}
      {data.starts_at && <p>{formatStoreTime(data.starts_at)}</p>}
      {calendar && <div><a className="button secondary" download="creostats-session.ics"
        href={'data:text/calendar;charset=utf-8,'+encodeURIComponent(calendar)}>Add to calendar</a></div>}
      {replyLink.success ? <div><a className="button" href={replyLink.data} rel="noreferrer">Open creator reply</a></div>
        : data.reply && <p className="preserve">{data.reply}</p>}
    </>}
  </article></main>;
}
