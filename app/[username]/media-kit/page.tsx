import { notFound } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';
import { MediaKitDocument } from '@/components/media-kit-document';
import { db } from '@/lib/supabase';
import { hasMediaKit, parseSite, usernameSchema } from '@/lib/site';
import { Print } from './print';
import { channelQuery, youtubeMediaMetrics } from '@/lib/youtube';

export const metadata = {robots:{index:false,follow:false},referrer:'no-referrer' as const};

export default async function MediaKit({params,searchParams}:{
  params:Promise<{username:string}>;searchParams:Promise<{share?:string}>;
}) {
  const {username} = await params;
  if (!usernameSchema.safeParse(username).success) notFound();
  const {share} = await searchParams;
  const client = await db();
  const {data:{user}} = await client.auth.getUser();
  const owned = user ? await client.from('creator_sites').select('draft')
    .eq('owner_id',user.id).eq('username',username).maybeSingle() : null;
  const token = z.uuid().safeParse(share);
  const shared = !owned?.data && token.success
    ? await client.rpc('read_shared_media_kit',{handle:username,share_token:token.data})
    : null;
  const site = parseSite(owned?.data?.draft ?? shared?.data);
  if (!site || !hasMediaKit(site)) notFound();
  const channel = site.syncYouTube ? site.blocks.find(block=>
    !block.hidden && block.kind === 'link' && (block.icon === 'youtube' || block.icon === 'shorts') && channelQuery(block.content)
  ) : undefined;
  const youtube = channel ? await youtubeMediaMetrics(channel.content) : null;
  return <main className="shell narrow stack public-creator-page media-kit-page">
    <div className="row between no-print"><Link href={owned?.data ? '/dashboard' : '/'+username}>{owned?.data ? 'Creator workspace' : 'Creator website'}</Link><Print/></div>
    <MediaKitDocument site={site} youtube={youtube}/>
  </main>;
}
