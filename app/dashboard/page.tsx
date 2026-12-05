import { socialAppDestination } from '@/lib/social-app';
import Link from 'next/link';
import { ShareProfile } from '@/components/share-profile';
import { StoryCardActions } from '@/components/story-card-actions';
import { categories, hasMediaKit, linkSlug, parseSite, usernameSchema } from '@/lib/site';
import { origin, requireCreatorSession } from '@/lib/supabase';
import { createSite, signOut } from './actions';
import { Editor } from './editor';
import { DashboardText } from './dashboard-text';

export default async function Dashboard({searchParams}:{searchParams:Promise<{status?:string;username?:string;section?:string}>}) {
  const {client,user} = await requireCreatorSession();
  const [result,params] = await Promise.all([client.from('creator_sites').select('username,draft').eq('owner_id',user.id).maybeSingle(), searchParams]);
  const row = result.data;
  const site = parseSite(row?.draft);
  if (result.error) return <main className="shell narrow"><p role="alert">Your workspace could not load. Check your Supabase configuration or try again.</p></main>;
  if (!row) return <main className="shell narrow"><form className="card stack" action={createSite}>
    <p className="eyebrow">Creator onboarding</p><h1>Claim your link.</h1>
    {params.status && <p role="alert">{params.status==='invalid'?'Check your name, username and category.':'This username could not be claimed. Try a different one.'}</p>}
    <label>Display name<input name="name" required maxLength={80}/></label>
    <label>Username<input name="username" defaultValue={usernameSchema.safeParse(params.username).data ?? ''} required minLength={3} maxLength={30} pattern="[a-z][a-z0-9\-]{2,29}" autoCapitalize="none"/></label>
    <label>Category<select name="category">{categories.map(category=><option key={category}>{category}</option>)}</select></label>
    <button className="button">Create draft</button>
  </form><form action={signOut}><button className="button secondary sign-out">Sign out</button></form></main>;
  if (!site) return <main className="shell narrow"><p role="alert">This draft contains invalid profile data.</p></main>;
  const [pro,publication,visits,clicks,productViews,checkouts,linkCounts,mediaKitShare,orderResults] = await Promise.all([
    client.from('creator_pro_access').select('owner_id').eq('owner_id',user.id).maybeSingle(),
    client.from('published_sites').select('content').eq('username',row.username).maybeSingle(),
    client.from('site_events').select('id',{count:'exact',head:true}).eq('username',row.username).eq('event_type','visit'),
    client.from('site_events').select('id',{count:'exact',head:true}).eq('username',row.username).eq('event_type','click'),
    client.from('site_events').select('id',{count:'exact',head:true}).eq('username',row.username).eq('event_type','product_view'),
    client.from('site_events').select('id',{count:'exact',head:true}).eq('username',row.username).eq('event_type','checkout_click'),
    client.rpc('creator_link_click_counts'),
    client.from('media_kit_shares').select('token').eq('username',row.username).maybeSingle(),
    Promise.all((['pending','approved','rejected'] as const).map(status=>
      client.from('store_orders').select('id',{count:'exact',head:true}).eq('status',status)
    )),
  ]);
  const [pendingOrders,approvedOrders,rejectedOrders] = orderResults.map(result=>result.error ? null : result.count);
  const totalOrders = pendingOrders !== null && approvedOrders !== null && rejectedOrders !== null
    ? pendingOrders + approvedOrders + rejectedOrders
    : null;
  const published = parseSite(publication.data?.content);
  const websiteUrl = new URL('/'+row.username,origin).href;
  const countBySlug = new Map<string,number>(
    (linkCounts.data ?? []).map((row:{slug:string;clicks:number})=>[row.slug, Number(row.clicks)])
  );
  const links = (published?.blocks ?? []).filter(block=>block.kind === 'link' && !block.hidden)
    .sort((a,b)=>(countBySlug.get(linkSlug(b)) ?? 0) - (countBySlug.get(linkSlug(a)) ?? 0));
  return <main className="shell stack studio-dashboard">
    <header className="card row between studio-dashboard-bar">
      <div className="studio-dashboard-title">
        <h1>My website</h1>
        {published && <Link href={websiteUrl}>{websiteUrl}</Link>}
      </div>
      <div className="row studio-dashboard-actions">
        {published && <ShareProfile name={published.name} path={websiteUrl} label="Share" showCopy/>}
        <form action={signOut}><button className="button secondary">Sign out</button></form>
      </div>
    </header>
    <Editor initial={site} initialSection={params.section === 'contact' ? 'Contact' : undefined} hasPro={Boolean(pro.data)} mediaKitPath={hasMediaKit(site) ? '/'+row.username+'/media-kit' : undefined} mediaKitToken={mediaKitShare.data?.token} analytics={<>
      <div className="row">
        <Link className="button secondary" href="/dashboard/chai">
          <DashboardText en="View treats" hi="ट्रीट देखें" hinglish="Treats dekho"/>
        </Link>
      </div>
      {!pro.error && (pro.data ? <div><Link className="button secondary" href="/dashboard/pro">Manage Pro</Link></div>
        : <section className="card studio-pro-promotion">
          <div className="stack">
            <h2>Make your page your own with Pro</h2>
            <p>Upload your own header images and product covers, pick premium themes and card designs, and add booking or inquiry cards.</p>
            <div><Link className="button" href="/dashboard/pro">View Pro plans</Link></div>
          </div>
          <div className="studio-pro-art" aria-hidden="true">
            <div className="studio-pro-art-header"/>
            <div className="studio-pro-art-avatar"/>
            <div className="studio-pro-art-line"/>
            <div className="studio-pro-art-card"/>
          </div>
        </section>)}
      <section className="stack" aria-labelledby="dashboard-orders">
        <div className="row between">
          <h2 id="dashboard-orders"><DashboardText en="UPI store orders" hi="UPI स्टोर ऑर्डर" hinglish="UPI store orders"/></h2>
          <Link className="button secondary" href="/dashboard/store?view=orders#upi-orders">
            <DashboardText en="Review orders" hi="ऑर्डर देखें" hinglish="Orders dekho"/>
          </Link>
        </div>
        <div className="analytics-metrics">
          <div className="metric" data-orders-pending={Boolean(pendingOrders)}>
            <strong>{pendingOrders?.toLocaleString('en-IN') ?? '—'}</strong>
            <DashboardText en="Pending review" hi="समीक्षा बाकी" hinglish="Review baaki"/>
          </div>
          <div className="metric">
            <strong>{approvedOrders?.toLocaleString('en-IN') ?? '—'}</strong>
            <DashboardText en="Approved" hi="स्वीकृत" hinglish="Approved"/>
          </div>
          <div className="metric">
            <strong>{rejectedOrders?.toLocaleString('en-IN') ?? '—'}</strong>
            <DashboardText en="Rejected" hi="अस्वीकृत" hinglish="Rejected"/>
          </div>
          <div className="metric">
            <strong>{totalOrders?.toLocaleString('en-IN') ?? '—'}</strong>
            <DashboardText en="All orders" hi="सभी ऑर्डर" hinglish="Sabhi orders"/>
          </div>
        </div>
        {totalOrders === null && <p role="status"><DashboardText en="Order counts are temporarily unavailable." hi="ऑर्डर की गिनती अभी उपलब्ध नहीं है।" hinglish="Order counts abhi available nahi hain."/></p>}
      </section>
      <div className="row between">
        <h2><DashboardText en="Website analytics" hi="वेबसाइट आँकड़े" hinglish="Website ke stats"/></h2>
        {published && <div className="row"><Link href={'/'+row.username}>Open public website</Link><a href="/dashboard/qr" download>Download website QR</a></div>}
      </div>
      <div className="analytics-metrics">
        <div className="metric"><strong>{visits.count ?? '—'}</strong><DashboardText en="Page visits" hi="पेज विज़िट" hinglish="Page visits"/></div>
        <div className="metric"><strong>{clicks.count ?? '—'}</strong><DashboardText en="Total link clicks" hi="कुल लिंक क्लिक" hinglish="Links par total clicks"/></div>
        <div className="metric"><strong>{productViews.count ?? '—'}</strong>Product views</div>
        <div className="metric"><strong>{checkouts.count ?? '—'}</strong>External checkout clicks</div>
      </div>
      <section className="card stack">
        <div className="row between"><h3><DashboardText en="Clicks by link" hi="हर लिंक के क्लिक" hinglish="Har link ke clicks"/></h3><p>All time</p></div>
        {linkCounts.error && <p role="status">Link counts are temporarily unavailable.</p>}
        {links.length ? <ul className="analytics-links">
          {links.map(block=>{
            const slug = linkSlug(block);
            return <li key={block.id}>
              <a href={'/'+row.username+'/'+slug}>{block.title}</a>
              <strong>{linkCounts.error ? '—' : (countBySlug.get(slug) ?? 0).toLocaleString()} clicks</strong>
              <div className="row">
                {socialAppDestination(block.content) && <ShareProfile name={block.title}
                  path={new URL('/'+row.username+'/'+slug+'/open',origin).href} copyOnlyLabel="Copy app link"/>}
                <a href={'/dashboard/qr?link='+encodeURIComponent(slug)} download>Download QR</a>
                <StoryCardActions kind="link" slug={slug}/>
              </div>
            </li>;
          })}
        </ul> : <p>{published ? 'Add and publish a link to start tracking its clicks.' : 'Publish your website to start tracking visits and clicks.'}</p>}
      </section>
    </>}/>
  </main>;
}
