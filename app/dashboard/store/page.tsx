import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { WhatsAppNumberFields } from '@/components/whatsapp-number-fields';
import { StoryCardActions } from '@/components/story-card-actions';
import { redirect } from 'next/navigation';
import { requireCreatorSession } from '@/lib/supabase';
import { saveProduct } from './actions';
import { productTypes } from '@/lib/store';
import { ProductMediaFields } from './product-media-fields';
import { StoreOrders } from './store-orders';
import { CheckoutFields, type StoreCheckout } from './checkout-fields';

type Product = {id:string;slug:string;name:string;description:string;published:boolean;product_type:keyof typeof productTypes;whatsapp_number:string|null;icon_path:string|null;cover_path:string|null} & StoreCheckout;
const messages:Record<string,string> = {
  'whatsapp-details':'Choose a paid listing type and enter a WhatsApp number with its country code, digits only.',
  'membership-checkout':'Choose external checkout for memberships and provide a recurring subscription link.',
  'booking-type':'Calendly links are available for 1-on-1 coaching listings.',
  artwork:'Custom artwork requires Pro and a valid image uploaded from this workspace.',
  policy:'Accept the Terms & Conditions and Privacy Policy to save your listing.',
  blocked:'This listing has been blocked and cannot be published.',
  invalid:'Check the product name and listing details.',
  limit:'Your plan’s store listing limit has been reached.',
  failed:'The product could not be saved.',
  saved:'Product saved.',
};

function ProductForm({product,hasPro}:{product?:Product;hasPro:boolean}) {
  return <form className="stack" action={saveProduct}>
    {product && <input name="id" type="hidden" value={product.id}/>}
    <label>Product type<select name="product_type" defaultValue={product?.product_type ?? 'pdf'}>
      {Object.entries(productTypes).map(([value,label])=><option key={value} value={value}>{label}</option>)}
    </select></label>
    <label>Product name<input name="name" maxLength={100} required defaultValue={product?.name}/></label>
    <label>Description<textarea name="description" rows={3} maxLength={2000} defaultValue={product?.description}/></label>
    {hasPro ? <ProductMediaFields icon={product?.icon_path} cover={product?.cover_path}/> : <details>
      <summary>Product artwork · Pro</summary>
      <div className="row">
        <img className="store-artwork-preview" src="/profile-art/notebooks.webp" alt="Example product cover with pastel notebooks"/>
        <p>Give each listing a custom cover and icon. <Link href="/dashboard/pro">View Pro</Link></p>
      </div>
    </details>}
    <CheckoutFields product={product}/>
    <WhatsAppNumberFields legend="WhatsApp contact for WhatsApp products" savedNumber={product?.whatsapp_number ?? undefined}/>
    <p>Use your delivery provider for instant downloads, your subscription checkout for memberships, or a paid Calendly booking link for coaching.</p>
    <p><Link href="/legal/terms" target="_blank">Terms &amp; Conditions</Link> · <Link href="/legal/privacy" target="_blank">Privacy Policy</Link></p>
    <label className="check"><input type="checkbox" name="accept_store_policy" required/>I accept the store policies and agree to handle payment, delivery, and buyer support for this product.</label>
    <label className="check"><input type="checkbox" name="published" defaultChecked={product?.published}/>List on my published website</label>
    <div className="row">
      <button className="button">Save listing</button>
      {product?.published && <StoryCardActions kind="product" slug={product.slug}/>}
    </div>
  </form>;
}

type StoreSession = Awaited<ReturnType<typeof requireCreatorSession>>;

async function StoreListings({client,user,username,status}:StoreSession & {username:string;status?:string}) {
  const {data:pro} = await client.from('creator_pro_access').select('owner_id').eq('owner_id',user.id).maybeSingle();
  const {data,error} = await client.from('external_products').select('id,slug,name,description,product_type,whatsapp_number,checkout_url,checkout_mode,upi_id,upi_payee,price_paise,published,icon_path,cover_path').eq('username',username).order('created_at',{ascending:false});
  const limit = pro ? 5 : 1;
  const listingCount = data?.length ?? 0;
  return <section className="stack" aria-labelledby="store-listings-heading">
    <h2 id="store-listings-heading">Listings</h2>
    <p>Offer a free resource, accept payment directly via UPI, or link to an external checkout.</p>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    {error ? <p role="alert">Your store could not load.</p> : <>
      <p>{listingCount} of {limit} listings used</p>
      {listingCount < limit && <details className="card store-listing">
        <summary><strong>New listing</strong><ChevronDown size={18} aria-hidden="true"/></summary>
        <ProductForm hasPro={Boolean(pro)}/>
      </details>}
      {data?.map(product=><details className="card store-listing" key={product.id}>
        <summary>
          <strong>{product.name}</strong>
          <small>{product.published ? "Listed" : "Draft"}</small>
          <ChevronDown size={18} aria-hidden="true"/>
        </summary>
        <ProductForm product={product} hasPro={Boolean(pro)}/>
      </details>)}
    </>}
  </section>;
}

export default async function Store({searchParams}:{searchParams:Promise<{view?:string;status?:string;orderStatus?:string}>}) {
  const session = await requireCreatorSession();
  const {client,user} = session;
  const {view,status,orderStatus} = await searchParams;
  const {data:site,error} = await client.from('creator_sites').select('username').eq('owner_id',user.id).maybeSingle();
  if (error) return <main className="shell narrow"><p role="alert">Your store could not load.</p></main>;
  if (!site) redirect('/dashboard');

  const showOrders = view === 'orders' || Boolean(orderStatus);
  return <main className="shell stack workspace-surface">
    <Link href="/dashboard">My website</Link>
    <h1>Digital store</h1>
    <div className="store-workspace">
      <nav className="store-workspace-nav" aria-label="Digital store sections">
        <Link className="button secondary" href="/dashboard/store" aria-current={showOrders ? undefined : 'page'}>Listings</Link>
        <Link className="button secondary" href="/dashboard/store?view=orders" aria-current={showOrders ? 'page' : undefined}>UPI orders</Link>
      </nav>
      {showOrders
        ? <StoreOrders client={client} username={site.username} status={orderStatus}/>
        : <StoreListings {...session} username={site.username} status={status}/>}
    </div>
  </main>;
}
