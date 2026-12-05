import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Store } from 'lucide-react';
import { rupeeAmount } from '@/lib/store';
import { notFound } from 'next/navigation';
import { SiteCard } from '@/components/site-card';
import { loadSite } from '@/lib/public-site';
import { CreatorPreview } from '@/app/example/preview/creator-preview';
import { configured, db } from '@/lib/supabase';
type Props = {params:Promise<{username:string}>};

export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {username} = await params;
  const site = await loadSite(username);
  if (!site) return {robots:{index:false,follow:false}};
  const canonical = '/'+username;
  return {title:site.name,description:site.bio || undefined,alternates:{canonical},openGraph:{title:site.name,description:site.bio,url:canonical}};
}
export default async function PublicWebsite({params}:Props) {
  const {username} = await params;
  const site = await loadSite(username);
  if (!configured) notFound();
  const client = await db();
  if (!site) {
    const {data:profile} = await client.rpc('read_named_creator_preview',{handle:username});
    if (!profile) notFound();
    return <CreatorPreview profile={profile}/>;
  }
  const [notes,products] = await Promise.all([
    client.rpc('public_chai_notes',{handle:username}),
    client.from('external_products').select('slug,name,checkout_mode,price_paise,cover_path,icon_path')
      .eq('username',username).eq('published',true).order('created_at',{ascending:false}).order('id').limit(3),
    client.rpc('record_site_event',{site_name:username}),
  ]);
  const media = process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/creator-media/';
  return <main className="shell narrow stack public-creator-page">
    <SiteCard site={site} username={username} store={!!products.data?.length && <section className="profile-store stack">
      <div className="row between">
        <h3 className="row"><Store size={18} aria-hidden="true"/>My products</h3>
        <Link href={`/${username}/store/browse`} className="profile-store-all">Visit store <ArrowUpRight size={16} aria-hidden="true"/></Link>
      </div>
      <ul className="profile-store-products" aria-label="Store products" tabIndex={products.data.length > 1 ? 0 : undefined}>
        {products.data.map(product=><li key={product.slug}>
          <Link href={`/${username}/product/${product.slug}`} prefetch={false} className="profile-store-product">
            <img className="profile-store-image" src={product.cover_path ? media+product.cover_path : product.icon_path ? media+product.icon_path : '/profile-art/notebooks.webp'} alt="" loading="lazy" data-icon={Boolean(!product.cover_path && product.icon_path)}/>
            <span><strong>{product.name}</strong>
              {product.checkout_mode === 'free' && <small>Free</small>}
              {product.checkout_mode === 'upi' && product.price_paise != null && <small>₹{rupeeAmount(product.price_paise)}</small>}
            </span>
            <ArrowUpRight size={16} aria-hidden="true"/>
          </Link>
        </li>)}
      </ul>
    </section>}/>
    {!!notes.data?.length && <section className="card stack"><h2>Treat messages</h2>
      {notes.data.map((note:{fan_name:string;message:string}, index:number)=><blockquote className="stack" key={index}>
        <p className="preserve">{note.message}</p><strong>{note.fan_name}</strong>
      </blockquote>)}
    </section>}
  </main>;
}
