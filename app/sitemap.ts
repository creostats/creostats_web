import type { MetadataRoute } from 'next';
import { policyLinks } from '@/components/policy-page';
import { configured, db, origin } from '@/lib/supabase';
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  const routes:MetadataRoute.Sitemap = ['/','/partners',...policyLinks.map(link=>link.href)].map(path=>({url:new URL(path,origin).href}));
  if (!configured) return routes;
  const client = await db();
  for (let offset=0; offset<49_000; offset+=500) {
    const {data,error} = await client.from('published_sites').select('username,updated_at').eq('discoverable',true).order('username').range(offset,offset+499);
    if (error) throw new Error('Sitemap profiles could not load.');
    routes.push(...data.map(row=>({url:new URL('/'+row.username,origin).href,lastModified:row.updated_at})));
    if (data.length<500) break;
  }
  return routes;
}
