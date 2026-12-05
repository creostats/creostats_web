import { notFound } from 'next/navigation';
import { SocialAppLink } from '@/components/social-app-link';
import { loadSite } from '@/lib/public-site';
import { linkSlug } from '@/lib/site';
import { socialAppDestination } from '@/lib/social-app';

export const metadata = {title:'Open link',robots:{index:false,follow:false}};

export default async function OpenLink({params}:{params:Promise<{username:string;slug:string}>}) {
  const {username,slug} = await params;
  const site = await loadSite(username);
  const block = site?.blocks.find(item=>item.kind === 'link' && !item.hidden && linkSlug(item) === slug);
  if (!block || !socialAppDestination(block.content)) notFound();
  const trackedLink = '/' + username + '/' + slug;

  return <main className="shell narrow stack">
    <section className="card stack">
      <h1>{block.title}</h1>
      <div className="row">
        <SocialAppLink className="button" href={trackedLink} destination={block.content} preferApp>Open in app</SocialAppLink>
        <a className="button secondary" href={trackedLink}>Open website</a>
      </div>
    </section>
  </main>;
}
