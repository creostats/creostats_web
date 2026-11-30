import { NextResponse } from 'next/server';
import { loadSite } from '@/lib/public-site';
import { linkSlug } from '@/lib/site';
import { db } from '@/lib/supabase';

export async function GET(_request:Request,{params}:{params:Promise<{username:string;slug:string}>}) {
  const {username,slug} = await params;
  const site = await loadSite(username);
  const block = site?.blocks.find(item=>item.kind==='link' && !item.hidden && linkSlug(item)===slug);
  if (!block) return new Response('Link not found.',{status:404});
  const client = await db();
  await client.rpc('record_site_event',{site_name:username,link_slug:slug});
  return NextResponse.redirect(block.content,{status:307,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
