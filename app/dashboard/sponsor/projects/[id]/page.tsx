import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { PendingSubmit } from '@/components/pending-submit';
import { requireCreatorSession } from '@/lib/supabase';
import { categories, mediaPlatforms, parseSite, whatsappNumber, type Site } from '@/lib/site';
import { sponsorBudgetText } from '@/lib/sponsor';
import { closeCampaign, selectCreator } from '../../actions';

const pageSize = 15;
const filterBatchSize = 50;

function audienceCounts(site:Site | null | undefined) {
  return Object.entries(mediaPlatforms).flatMap(([platform,label])=>{
    const account = site?.blocks.find(block=>block.kind === 'link' && !block.hidden
      && block.icon === platform && block.audienceCount !== undefined);
    return account?.audienceCount === undefined ? [] : [{platform,label,count:account.audienceCount}];
  });
}

function minimumCount(value:unknown) {
  if (typeof value !== 'string' || !/^\d{1,11}$/.test(value)) return 0;
  return Number(value);
}
const messages:Record<string,string> = {
  posted:'Campaign published.',
  'applications-closed':'Applications closed.',
  'creator-selected':'Creator selected. They can now see your contact details.',
  'selection-failed':'Could not select this creator. The campaign may have closed. Refresh and try again.',
  failed:'Could not close applications. Try again.',
};

export default async function SponsorProject({params,searchParams}:{
  params:Promise<{id:string}>;
  searchParams:Promise<{q?:string;filter?:string;sort?:string;category?:string;followers?:string;subscribers?:string;page?:string;status?:string}>;
}) {
  const [{id},query,{client,user}] = await Promise.all([params,searchParams,requireCreatorSession('sponsor')]);
  if (!z.uuid().safeParse(id).success) notFound();
  const {data:project,error} = await client.from('sponsor_opportunities')
    .select('id,brand,title,brief,budget,budget_per_creator_inr,creators_needed,deal_type,open,connect_cost')
    .eq('id',id).eq('sponsor_id',user.id).maybeSingle();
  if (error) return <main className="shell narrow stack"><Link href="/dashboard/sponsor#sponsor-projects">Back to your campaigns</Link><p role="alert">This campaign could not load.</p></main>;
  if (!project) notFound();

  const path = '/dashboard/sponsor/projects/'+id;
  const username = typeof query.q === "string" ? query.q.toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,30) : "";
  const filter = query.filter === 'selected' || query.filter === 'pending' ? query.filter : 'all';
  const sort = query.sort === 'oldest' ? 'oldest' : 'newest';
  const page = Math.max(1,Math.min(10000,Number.parseInt(query.page ?? '1',10) || 1));
  const offset = (page-1)*pageSize;
  const applicants = client.from('sponsor_applications');
  const category = categories.find(value=>value === query.category) ?? '';
  const followers = minimumCount(query.followers);
  const subscribers = minimumCount(query.subscribers);
  const hasProfileFilters = Boolean(category || followers || subscribers);

  function loadApplicants(start:number,size:number) {
    let request = applicants.select('creator_id,creator_username,proposal,selected,created_at',{count:'exact'}).eq('opportunity_id',id);
    if (username) request = request.ilike('creator_username','%'+username+'%');
    if (filter !== 'all') request = request.eq('selected',filter === 'selected');
    return request.order('created_at',{ascending:sort === 'oldest'}).order('creator_id').range(start,start+size-1);
  }

  async function loadApplicantPage() {
    type Application = NonNullable<Awaited<ReturnType<typeof loadApplicants>>['data']>[number];
    const data:{application:Application;site:Site | null | undefined}[] = [];
    let count = 0;
    const size = hasProfileFilters ? filterBatchSize : pageSize;
    for (let start = hasProfileFilters ? 0 : offset; ; start += size) {
      const batch = await loadApplicants(start,size);
      if (batch.error) return {error:true,data:[],count:0};
      const rows = batch.data ?? [];
      const profiles = rows.length
        ? await client.from('published_sites').select('username,content').in('username',rows.map(row=>row.creator_username))
        : null;
      if (profiles?.error && hasProfileFilters) return {error:true,data:[],count:0};
      const sites = new Map(profiles?.data?.map(row=>[row.username,parseSite(row.content)]));
      for (const application of rows) {
        const site = sites.get(application.creator_username);
        if (!hasProfileFilters) {
          data.push({application,site});
          continue;
        }
        if (category && site?.category !== category) continue;
        const audience = audienceCounts(site);
        const followerCount = audience.reduce((sum,platform)=>platform.platform === 'youtube' ? sum : sum+platform.count,0);
        const subscriberCount = audience.find(platform=>platform.platform === 'youtube')?.count ?? 0;
        if (followerCount < followers || subscriberCount < subscribers) continue;
        if (count >= offset && data.length < pageSize) data.push({application,site});
        count++;
      }
      if (!hasProfileFilters) return {error:false,data,count:batch.count ?? 0};
      if (rows.length < size || start+size >= (batch.count ?? Infinity)) return {error:false,data,count};
    }
  }

  const [filtered,total,selected,access] = await Promise.all([
    loadApplicantPage(),
    applicants.select('creator_id',{count:'exact',head:true}).eq('opportunity_id',id),
    applicants.select('creator_id',{count:'exact',head:true}).eq('opportunity_id',id).eq('selected',true),
    client.from('sponsor_access').select('user_id').eq('user_id',user.id).maybeSingle(),
  ]);
  const countFormat = new Intl.NumberFormat('en-IN');
  const canSelect = Boolean(access.data && project.open && selected.count !== null && selected.count < project.creators_needed);
  const href = (next:number)=>path+'?'+new URLSearchParams({q:username,filter,sort,category,followers:String(followers || ''),subscribers:String(subscribers || ''),page:String(next)});
  const date = new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'});

  return <main className="shell stack workspace-surface sponsor-project-page">
    <Link href="/dashboard/sponsor#sponsor-projects">Back to your campaigns</Link>
    <header className="card stack">
      <div className="row between">
        <span>{project.brand}</span>
        <strong>{project.open ? 'Open' : selected.count !== null && selected.count >= project.creators_needed ? 'Filled' : 'Closed'}</strong>
      </div>
      <h1>{project.title}</h1>
      <div className="row sponsor-project-summary">
        <strong>{sponsorBudgetText(project.budget_per_creator_inr,project.budget)}</strong>
        <span>{total.count ?? '—'} applied</span>
        <span>{selected.count ?? '—'} of {project.creators_needed} selected</span>
        <span>{project.connect_cost} Pitches to apply</span>
      </div>
      <section className="stack" aria-label="Campaign brief"><h2>Brief</h2><p className="preserve">{project.brief}</p></section>
      {project.open && <form action={closeCampaign}>
        <input type="hidden" name="opportunity" value={project.id}/>
        <PendingSubmit className="button secondary" pendingLabel="Closing…">Close applications</PendingSubmit>
      </form>}
    </header>
    {query.status && messages[query.status] && <p role="status">{messages[query.status]}</p>}
    <section className="stack" aria-labelledby="project-applicants">
      <h2 id="project-applicants">Applicants</h2>
      <form action={path} className="card row sponsor-project-filters">
        <label>Creator username<input type="search" name="q" defaultValue={username} maxLength={30} placeholder="@username"/></label>
        <label>Status<select name="filter" defaultValue={filter}><option value="all">All applicants</option><option value="pending">Not selected</option><option value="selected">Selected</option></select></label>
        <label>Sort by<select name="sort" defaultValue={sort}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
        <label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Minimum combined followers<input type="number" name="followers" min={0} max={30000000000} step={1} defaultValue={followers || ''}/><small>Instagram, TikTok and Facebook</small></label>
        <label>Minimum YouTube subscribers<input type="number" name="subscribers" min={0} max={10000000000} step={1} defaultValue={subscribers || ''}/></label>
        <button className="button">Apply filters</button>
        {(username || filter !== 'all' || sort !== 'newest' || hasProfileFilters) && <Link href={path}>Clear</Link>}
      </form>
      {filtered.error ? <p role="alert">Applicants could not load.</p> : <>
        <p>{filtered.count ?? 0} matching {(filtered.count ?? 0) === 1 ? 'applicant' : 'applicants'}</p>
        {!filtered.data?.length && <p>{total.count === 0 ? 'No applications yet.' : 'No applicants on this page match your filters.'}</p>}
        {filtered.data.map(({application,site})=>{
          const audience = audienceCounts(site);
          const email = site?.contact;
          const whatsapp = whatsappNumber.safeParse(site?.contactWhatsApp).data;
          return <article className="card stack" key={application.creator_id}>
            <div className="row between">
              <h3>@{application.creator_username}</h3>
              <span>{application.selected ? 'Selected' : 'Applied'} · {date.format(new Date(application.created_at))}</span>
            </div>
            <div className="row sponsor-project-summary">
              <strong>{site?.category ?? 'Category unavailable'}</strong>
              {audience.map(({platform,label,count})=><span key={platform}>
                {label} · {countFormat.format(count)} {platform === 'youtube'
                  ? count === 1 ? 'subscriber' : 'subscribers'
                  : count === 1 ? 'follower' : 'followers'}
              </span>)}
              {audience.length === 0 && <span>Audience counts unavailable</span>}
            </div>
            {audience.length > 0 && <small>Creator-reported audience counts</small>}
            <p className="preserve">{application.proposal}</p>
            {(email || whatsapp) && <div className="stack">
              {email && <div className="row sponsor-project-summary">
                <a className="button secondary" href={'mailto:'+encodeURIComponent(email).replace(/%40/g,'@')}>Email creator</a>
                <span style={{overflowWrap:'anywhere'}}>{email}</span>
              </div>}
              {whatsapp && <div className="row sponsor-project-summary">
                <a className="button secondary" href={'https://wa.me/'+whatsapp} target="_blank" rel="noopener noreferrer">Message on WhatsApp</a>
                <span>+{whatsapp}</span>
              </div>}
            </div>}
            <div className="row">
              <Link className="button secondary" href={'/'+application.creator_username} target="_blank" rel="noopener noreferrer">Visit profile</Link>
              {canSelect && !application.selected && <form action={selectCreator}>
                <input type="hidden" name="campaign" value={project.id}/>
                <input type="hidden" name="applicant" value={application.creator_id}/>
                <PendingSubmit className="button secondary" pendingLabel="Selecting…">Select creator</PendingSubmit>
              </form>}
            </div>
          </article>;
        })}
        <nav className="row" aria-label="Applicant pages">
          {page > 1 && <Link href={href(page-1)}>Previous</Link>}
          {(filtered.count ?? 0) > offset+pageSize && <Link href={href(page+1)}>Next</Link>}
        </nav>
      </>}
    </section>
  </main>;
}
