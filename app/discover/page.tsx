import type { Metadata } from 'next';
import Link from 'next/link';
import { categories, parseSite } from '@/lib/site';
import { configured, db } from '@/lib/supabase';

export const metadata:Metadata = {
  title:'Discover Indian Creators',
  description:'Find Indian creators, browse their portfolios, and discover collaborators for your next campaign.',
  alternates:{canonical:'/discover'},
};

export default async function Discover({searchParams}:{searchParams:Promise<{q?:string;category?:string;p?:string}>}) {
  const params = await searchParams;
  const query = String(params.q || '').trim().slice(0,80);
  const category = String(params.category || '');
  const page = Math.min(1000, Math.max(1, Number.parseInt(params.p || '', 10) || 1));
  const client = configured ? await db() : null;
  let request = client?.from('published_sites').select('username,content').eq('discoverable',true);
  if (query) request = request?.ilike('content->>name', '%'+query.replace(/[\\%_]/g, value=>'\\'+value)+'%');
  if (categories.some(value=>value===category)) request = request?.eq('content->>category',category);
  const result = request ? await request.order('username').range((page-1)*24,page*24) : null;
  const creators = (result?.data || []).slice(0,24).flatMap(row=>{
    const site = parseSite(row.content);
    return site ? [{site,username:row.username}] : [];
  });
  const href = (n:number)=>'/discover?'+new URLSearchParams({q:query,category,p:String(n)});
  return <main className="shell stack">
    <p className="eyebrow">Creator discovery</p><h1>Find your next collaborator.</h1>
    <form className="filters card"><label>Search by name<input name="q" defaultValue={query} maxLength={80}/></label>
      <label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label>
      <button className="button">Search</button></form>
    {!configured ? <p>The directory needs a connected Supabase project.</p> : result?.error ? <p role="alert">The directory could not load.</p> : creators.length ? <div className="tiles">{creators.map(({site,username})=><article className="card stack" key={username}><p className="eyebrow">{site.category}</p><h2>{site.name}</h2><p>{site.bio}</p><Link href={'/'+username}>View website</Link></article>)}</div> : <p>No published profiles match your search.</p>}
    <div className="row">{page>1 && <Link href={href(page-1)}>Previous page</Link>}{(result?.data?.length || 0)>24 && page<1000 && <Link href={href(page+1)}>Next page</Link>}</div>
  </main>;
}
