import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight, Store } from 'lucide-react';
import { ProductArtwork } from '@/components/product-artwork';
import { loadSite } from '@/lib/public-site';
import { db } from '@/lib/supabase';
import { productTypes, rupeeAmount } from '@/lib/store';

export default async function CreatorStore({params}:{params:Promise<{username:string}>}) {
  const {username} = await params;
  const site = await loadSite(username);
  if (!site) notFound();

  const client = await db();
  const {data,error} = await client.from('external_products')
    .select('slug,name,description,product_type,checkout_mode,price_paise,icon_path,cover_path')
    .eq('username',username).eq('published',true).order('created_at',{ascending:false});

  return <main className="shell narrow stack public-creator-page">
    <Link href={'/'+username}>Back to {site.name}</Link>
    <header className="store-heading"><Store size={25} aria-hidden="true"/><h1>{site.name} store</h1></header>
    {error ? <p role="alert">The store could not load. Try refreshing.</p>
      : !data?.length ? <p>No products are listed yet.</p>
      : <div className="creator-store-grid">
        {data.map(product=>{
          const kind = product.product_type as keyof typeof productTypes;
          return <article className="creator-store-product" key={product.slug}>
            <ProductArtwork kind={kind} icon={product.icon_path} cover={product.cover_path}/>
            <div className="stack store-card-body">
            <small className="store-card-type">{productTypes[kind] ?? productTypes.other}</small>
            <h2>{product.name}</h2>
            {product.description && <p className="preserve">{product.description}</p>}
            {product.checkout_mode === 'free' && <strong>Free</strong>}
            {product.checkout_mode === 'upi' && product.price_paise != null && <strong>₹{rupeeAmount(product.price_paise)}</strong>}
            <Link className="button secondary" href={`/${username}/product/${product.slug}`} prefetch={false}>View product <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
          </article>;
        })}
      </div>}
  </main>;
}
