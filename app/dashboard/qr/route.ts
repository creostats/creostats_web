import QRCode from 'qrcode';
import { origin, requireCreatorSession } from '@/lib/supabase';
import { linkSlug, parseSite } from '@/lib/site';

export async function GET(request:Request) {
  const {client,user} = await requireCreatorSession();
  const {data:owned,error:ownerError} = await client.from('creator_sites').select('username').eq('owner_id',user.id).maybeSingle();
  if (ownerError) return new Response('Could not load your website.',{status:500});
  if (!owned) return new Response('Website not found.',{status:404});
  const {data:published,error} = await client.from('published_sites').select('content').eq('username',owned.username).maybeSingle();
  if (error) return new Response('Could not load your publication.',{status:500});
  if (!published) return new Response('Publish your website first.',{status:404});
  const slug = new URL(request.url).searchParams.get('link');
  const site = parseSite(published.content);
  if (slug && !site?.blocks.some(block=>block.kind==='link' && !block.hidden && linkSlug(block)===slug)) {
    return new Response('Published link not found.',{status:404});
  }
  const path = '/'+owned.username+(slug ? '/'+slug : '');
  const png = await QRCode.toBuffer(new URL(path,origin).href,{width:512});
  return new Response(new Uint8Array(png),{headers:{
    'Content-Type':'image/png',
    'Cache-Control':'private, no-store',
    'Content-Disposition':`attachment; filename="${owned.username}${slug ? '-'+slug : ''}-qr.png"`,
  }});
}
