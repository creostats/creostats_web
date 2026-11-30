import { origin, requireCreatorSession } from '@/lib/supabase';
import { linkSlug, parseSite } from '@/lib/site';
import { productSlug } from '@/lib/store';
import { storyCard } from '@/lib/story-card';

export const runtime = 'nodejs';

export async function GET(request:Request) {
  const {client,user} = await requireCreatorSession();
  const query = new URL(request.url).searchParams;
  const slug = query.get('slug') ?? '';
  const kind = query.get('kind');
  if ((kind !== 'link' && kind !== 'product') || !productSlug.safeParse(slug).success) {
    return new Response('Invalid story card request.',{status:400});
  }

  const {data:owned,error:ownerError} = await client.from('creator_sites')
    .select('username').eq('owner_id',user.id).maybeSingle();
  if (ownerError) return new Response('Could not load your website.',{status:500});
  if (!owned) return new Response('Creator website not found.',{status:404});

  const {data:publication,error:publishError} = await client.from('published_sites')
    .select('content').eq('username',owned.username).maybeSingle();
  if (publishError) return new Response('Could not load your publication.',{status:500});
  const site = parseSite(publication?.content);
  if (!site) return new Response('Publish your website first.',{status:404});

  let title: string | undefined;
  if (kind === 'link') {
    title = site.blocks.find(block=>block.kind==='link' && !block.hidden && linkSlug(block)===slug)?.title;
  } else {
    const {data:product,error} = await client.from('external_products').select('name')
      .eq('username',owned.username).eq('slug',slug).eq('published',true).maybeSingle();
    if (error) return new Response('Could not load the product.',{status:500});
    title = product?.name;
  }
  if (!title) return new Response('Published item not found.',{status:404});

  const path = kind === 'product' ? `/${owned.username}/product/${slug}` : `/${owned.username}/${slug}`;
  const image = await storyCard({creator:site.name,title,url:new URL(path,origin).href,kind});
  image.headers.set('Content-Disposition',`attachment; filename="${owned.username}-${slug}-story.png"`);
  return image;
}
