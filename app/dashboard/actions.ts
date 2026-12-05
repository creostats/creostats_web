'use server';

import { affiliateImage } from '@/lib/affiliate-image';
import { redirect } from 'next/navigation';
import { youtubeSubscriberCount } from '@/lib/youtube';
import { requireCreatorSession } from '@/lib/supabase';
import { creatorFeaturedCards, isProCardFinish, siteSchema, usernameSchema } from '@/lib/site';

export async function createSite(form: FormData) {
  const {client,user} = await requireCreatorSession();
  const username = usernameSchema.safeParse(String(form.get('username')).trim().toLowerCase());
  const site = siteSchema.safeParse({name:form.get('name'),bio:'',category:form.get('category'),theme:'studio',discoverable:false,blocks:[],contact:'',kit:''});
  if (!site.success || !username.success) redirect('/dashboard?status=invalid');
  const {error} = await client.from('creator_sites').insert({owner_id:user.id,username:username.data,draft:site.data});
  redirect(error ? '/dashboard?status=unavailable' : '/dashboard');
}
export async function saveSite(payload: unknown, publish: boolean) {
  const {client,user} = await requireCreatorSession();
  const site = siteSchema.safeParse(payload);
  if (!site.success) {
    const issues = site.error.issues;
    const featuredIssue = issues.find(issue=>issue.path[0] === 'featuredCards' || issue.path[0] === 'featured');
    if (featuredIssue) {
      const cardNumber = featuredIssue.path[1];
      const field = featuredIssue.path.at(-1);
      const label = typeof cardNumber === 'number' ? 'Custom card ' + (cardNumber + 1) : 'Your custom cards';
      if (field === 'upiId') return {error:label + ' needs a valid UPI ID, such as yourname@bank.'};
      if (field === 'chaiAmount') return {error:label + ' needs a whole-rupee treat amount from ₹1 to ₹1,00,000.'};
      if (field === 'upiPayee') return {error:label + ' needs a UPI payee name of up to 80 characters.'};
      return {error:label + ' is incomplete or invalid. Treat cards need both a UPI ID and a payee name.'};
    }
    return {error:'Check your profile, links, and wishlist. Each recommendation needs a product name and a supported retailer URL.'};
  }
  const cards = creatorFeaturedCards(site.data);
  const hasInquiry = cards.some(card=>card.kind === 'inquiry');
  const proContactTools = hasInquiry || cards.some(card=>card.kind === 'meeting');
  if (hasInquiry && !site.data.contact) return {error:'Add a public business email for your inquiry form.'};
  const proTheme = site.data.theme !== 'studio';
  const proFinish = cards.some(card=>isProCardFinish(card.surface));
  if (proFinish || proTheme || proContactTools || site.data.animateProfile || site.data.mascot || site.data.headerPreset) {
    const {data:pro,error:proError} = await client.from('creator_pro_access').select('owner_id').eq('owner_id',user.id).maybeSingle();
    if (proError) return {error:'Could not check Pro access. Try saving again.'};
    if (!pro && proFinish) return {error:'Pro is required to save premium card finishes.'};
    if (!pro && proTheme) return {error:'Choose Studio or upgrade to Pro to save this theme.'};
    if (!pro && proContactTools) return {error:'Pro is required for inquiry forms and meeting cards.'};
    if (!pro) return {error:site.data.headerPreset ? 'Pro is required to save this header background.' : 'Pro is required for profile animations and mascots.'};
  }
  const {error} = publish
    ? await client.rpc('publish_site',{payload:site.data})
    : await client.from('creator_sites').update({draft:site.data}).eq('owner_id',user.id).select('owner_id').single();
  if (error?.code === 'LC004') return {error:'Pro is required for profile animations and mascots.'};
  if (error?.code === 'LC001') return {error:'Pro is required to publish Pro fonts.'};
  return {error:error ? (publish ? 'The website could not be published.' : 'The draft could not be saved.') : null};
}
export async function signOut() {
  const {client} = await requireCreatorSession();
  await client.auth.signOut();
  redirect('/');
}

export async function lookupYouTubeSubscribers(channel: string): Promise<{count:number;error?:never} | {error:string;count?:never}> {
  await requireCreatorSession();
  if (typeof channel !== 'string' || channel.length > 500) return {error:'Use a YouTube channel link or @handle.'};
  return youtubeSubscriberCount(channel);
}
export async function uploadCreatorImage(form: FormData) {
  const {client,user} = await requireCreatorSession();
  const kind = form.get('kind');
  const file = form.get('file');
  if (kind !== 'icon' && kind !== 'banner' && kind !== 'header' && kind !== 'product-icon' && kind !== 'product-cover') return {error:'Unknown upload type.'};
  const maxSize = kind === 'header' ? 3145728 : 921600;
  if (!(file instanceof File) || !file.size || file.size > maxSize) {
    return {error:kind === 'header' ? 'Choose an image or video up to 3 MB.' : 'Choose an image up to 900 KB.'};
  }

  const bytes = new Uint8Array(await file.slice(0,12).arrayBuffer());
  const hasBytes = (offset:number, signature:number[]) => signature.every((byte,index)=>bytes[offset+index]===byte);
  const extension = hasBytes(0,[137,80,78,71,13,10,26,10]) ? 'png'
    : hasBytes(0,[255,216,255]) ? 'jpg'
    : hasBytes(0,[82,73,70,70]) && hasBytes(8,[87,69,66,80]) ? 'webp'
    : kind === 'header' && hasBytes(4,[102,116,121,112]) ? 'mp4'
    : kind === 'header' && hasBytes(0,[26,69,223,163]) ? 'webm'
    : null;
  if (!extension) return {error:kind === 'header' ? 'Choose PNG, JPEG, WebP, MP4 or WebM.' : 'Choose a PNG, JPEG or WebP image.'};

  if (kind !== 'icon') {
    const {data,error} = await client.from('creator_pro_access').select('owner_id').eq('owner_id',user.id).maybeSingle();
    if (error) return {error:'Pro access could not be verified.'};
    if (!data) return {error:'Custom media uploads require Pro access.'};
  }

  const path = `${user.id}/${kind}/${crypto.randomUUID()}.${extension}`;
  const fileType = extension === 'jpg' ? 'image/jpeg'
    : extension === 'mp4' || extension === 'webm' ? `video/${extension}`
    : `image/${extension}`;
  const {error} = await client.storage.from('creator-media').upload(path,file,{contentType:fileType,cacheControl:'3600'});
  return error ? {error:'Image upload failed. Try again.'} : {path};
}

export async function setMediaKitShare(enabled:boolean) {
  const {client} = await requireCreatorSession();
  if (typeof enabled !== 'boolean') return {error:'Invalid share setting.'};
  const {error} = await client.rpc('set_media_kit_share',{enabled});
  return {error:error ? 'Sharing could not be updated.' : null};
}

export async function resolveAffiliateImage(value:unknown) {
  await requireCreatorSession();
  if (typeof value !== 'string' || value.length > 500) return null;
  return affiliateImage(value.trim());
}
