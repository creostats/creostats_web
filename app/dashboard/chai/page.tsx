import Link from 'next/link';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCreatorSession } from '@/lib/supabase';

async function reviewChai(form:FormData) {
  'use server';
  const {client} = await requireCreatorSession();
  const data = z.object({id:z.uuid(),status:z.enum(['approved','rejected'])}).safeParse(Object.fromEntries(form));
  if (!data.success) redirect('/dashboard/chai?status=failed');
  const result = await client.from('creator_chai_tips').update({status:data.data.status})
    .eq('id',data.data.id).eq('status','pending').select('id').maybeSingle();
  redirect('/dashboard/chai?status='+(result.error || !result.data ? 'failed' : data.data.status));
}

export default async function ChaiReview({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const {client} = await requireCreatorSession();
  const {status} = await searchParams;
  const {data,error} = await client.from('creator_chai_tips').select('id,payment_ref,fan_name,message').eq('status','pending').order('created_at');
  return <main className="shell narrow stack workspace-surface">
    <Link href="/dashboard">Creator dashboard</Link><h1>Chai tips</h1>
    <p>Check that ₹49 arrived in your UPI account and matches the reference before approving a note.</p>
    {status && <p role="status">{status === 'approved' ? 'Note published.' : status === 'rejected' ? 'Note rejected.' : 'Could not update the note.'}</p>}
    {error ? <p role="alert">Could not load pending notes.</p> : !data?.length ? <p>No pending notes.</p> : data.map(tip=><article key={tip.id} className="card stack">
      <h2>{tip.fan_name}</h2><p className="preserve">{tip.message}</p><p>Payment reference <strong>{tip.payment_ref}</strong></p>
      <form action={reviewChai} className="row">
        <input type="hidden" name="id" value={tip.id}/>
        <button className="button" name="status" value="approved">Confirm payment and publish</button>
        <button className="button secondary" name="status" value="rejected">Reject</button>
      </form>
    </article>)}
  </main>;
}
