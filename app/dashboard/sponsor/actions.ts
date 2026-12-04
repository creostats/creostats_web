'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCreatorSession } from '@/lib/supabase';
import { sponsorBriefMaxLength, sponsorMaxInteger, sponsorMinimumBudget } from '@/lib/sponsor';
import { urlSchema } from '@/lib/site';

export async function postCampaign(form:FormData) {
  const {client,user} = await requireCreatorSession('sponsor');
  const {data:access,error:accessError} = await client.from('sponsor_access').select('user_id').eq('user_id',user.id).maybeSingle();
  if (accessError) redirect('/dashboard/sponsor?status=failed');
  if (!access) redirect('/dashboard/sponsor?status=sponsor-only');
  const deliverableCount = z.coerce.number().int().min(0).max(999).default(0);
  const result = z.object({
    deal_type:z.enum(['paid','barter']),
    brand:z.string().trim().min(1).max(80),
    title:z.string().trim().min(1).max(100),
    brief:z.string().trim().min(1).max(sponsorBriefMaxLength),
    posts:deliverableCount,
    stories:deliverableCount,
    reels:deliverableCount,
    creators_needed:z.coerce.number().int().min(1).max(sponsorMaxInteger),
    contact_email:z.string().trim().max(254).pipe(z.email()),
  }).safeParse(Object.fromEntries(form));
  if (!result.success) redirect('/dashboard/sponsor?status=invalid');

  const paid = result.data.deal_type === 'paid';
  const cash = z.coerce.number().int().min(sponsorMinimumBudget).max(sponsorMaxInteger).safeParse(form.get('amount_per_creator'));
  const barter = z.string().trim().min(1).max(80).safeParse(form.get('barter_offer'));
  if ((paid && !cash.success) || (!paid && !barter.success)) redirect('/dashboard/sponsor?status=budget-invalid');
  const {posts,stories,reels,brief} = result.data;
  const deliverables = [
    posts && posts+(posts === 1 ? ' post' : ' posts'),
    stories && stories+(stories === 1 ? ' Story' : ' Stories'),
    reels && reels+(reels === 1 ? ' Reel' : ' Reels'),
  ].filter(Boolean);
  const projectBrief = deliverables.length
    ? 'Deliverables per creator: '+deliverables.join(', ')+'\n\n'+brief
    : brief;
  const {data:projectId,error} = await client.rpc('post_sponsor_project',{
    project_brand:result.data.brand,project_title:result.data.title,project_brief:projectBrief,
    project_deal_type:result.data.deal_type,requested_creators:result.data.creators_needed,
    sponsor_email:result.data.contact_email,amount_per_creator:paid ? cash.data : null,barter_offer:paid ? null : barter.data,
  });
  const id = z.uuid().safeParse(projectId);
  if (!error && id.success) redirect('/dashboard/sponsor/projects/'+id.data+'?status=posted');
  redirect('/dashboard/sponsor?status='+(error?.code === 'LC014' ? 'sponsor-only' : error?.code === 'LC015' ? 'budget-invalid' : 'failed'));
}

export async function closeCampaign(form:FormData) {
  const {client,user} = await requireCreatorSession('sponsor');
  const id = z.uuid().safeParse(form.get('opportunity'));
  if (!id.success) redirect('/dashboard/sponsor?status=invalid');
  const {error} = await client.from('sponsor_opportunities').update({open:false}).eq('id',id.data).eq('sponsor_id',user.id).select('id').single();
  redirect('/dashboard/sponsor/projects/'+id.data+'?status='+(error ? 'failed' : 'applications-closed'));
}

export async function requestSponsorVerification(form:FormData) {
  const {client} = await requireCreatorSession('sponsor');
  const input = z.object({brand:z.string().trim().min(1).max(80),website:urlSchema})
    .safeParse({brand:form.get('brand'),website:form.get('website')});
  if (!input.success) redirect('/dashboard/sponsor?status=verification-invalid');
  const {error} = await client.from('sponsor_verification_requests').insert(input.data);
  redirect('/dashboard/sponsor?status='+(error?.code === '23505' ? 'verification-pending' : error ? 'failed' : 'verification-sent'));
}

export async function selectCreator(form:FormData) {
  const {client} = await requireCreatorSession('sponsor');
  const input = z.object({campaign_id:z.uuid(),applicant_id:z.uuid()})
    .safeParse({campaign_id:form.get('campaign'),applicant_id:form.get('applicant')});
  if (!input.success) redirect('/dashboard/sponsor?status=invalid');
  const {data,error} = await client.rpc('select_sponsor_creator',input.data);
  redirect('/dashboard/sponsor/projects/'+input.data.campaign_id+'?status='+(error || !data ? 'selection-failed' : 'creator-selected'));
}
