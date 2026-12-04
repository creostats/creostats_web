import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { PendingSubmit } from '@/components/pending-submit';
import { requireCreatorSession } from '@/lib/supabase';
import { mediaPlatforms, parseSite } from '@/lib/site';
import { sponsorBudgetText } from '@/lib/sponsor';
import { closeCampaign, selectCreator } from '../../actions';

const pageSize = 15;
const messages:Record<string,string> = {
  posted:'Campaign published.',
  'applications-closed':'Applications closed.',
  'creator-selected':'Creator selected. They can now see your contact details.',
  'selection-failed':'Could not select this creator. The campaign may have closed. Refresh and try again.',
  failed:'Could not close applications. Try again.',
};

export default async function SponsorProject({params,searchParams}:{
  params:Promise<{id:string}>;
  searchParams:Promise<{q?:string;filter?:string;sort?:string;page?:string;status?:string}>;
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
  let results = applicants.select('creator_id,creator_username,proposal,selected,created_at',{count:'exact'}).eq('opportunity_id',id);
  if (username) results = results.ilike("creator_username","%"+username+"%");
  if (filter !== 'all') results = results.eq('selected',filter === 'selected');
  const [filtered,total,selected,access] = await Promise.all([
    results.order('created_at',{ascending:sort === 'oldest'}).order('creator_id').range(offset,offset+pageSize-1),
    applicants.select('creator_id',{count:'exact',head:true}).eq('opportunity_id',id),
    applicants.select('creator_id',{count:'exact',head:true}).eq('opportunity_id',id).eq('selected',true),
    client.from('sponsor_access').select('user_id').eq('user_id',user.id).maybeSingle(),
  ]);
  const usernames = filtered.data?.map(application=>application.creator_username) ?? [];
  const profiles = usernames.length
    ? await client.from('published_sites').select('username,content').in('username',usernames)
    : null;
  const sites = new Map(profiles?.data?.map(row=>[row.username,parseSite(row.content)]));
  const countFormat = new Intl.NumberFormat('en-IN');
  const canSelect = Boolean(access.data && project.open && selected.count !== null && selected.count < project.creators_needed);
  const href = (next:number)=>path+'?'+new URLSearchParams({q:username,filter,sort,page:String(next)});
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
        <button className="button">Apply filters</button>
        {(username || filter !== 'all' || sort !== 'newest') && <Link href={path}>Clear</Link>}
      </form>
      {filtered.error ? <p role="alert">Applicants could not load.</p> : <>
        <p>{filtered.count ?? 0} matching {(filtered.count ?? 0) === 1 ? 'applicant' : 'applicants'}</p>
        {!filtered.data?.length && <p>{total.count === 0 ? 'No applications yet.' : 'No applicants on this page match your filters.'}</p>}
        {filtered.data?.map(application=>{
          const site = sites.get(application.creator_username);
          const audience = Object.entries(mediaPlatforms).flatMap(([platform,label])=>{
            const account = site?.blocks.find(block=>block.kind === 'link' && !block.hidden
              && block.icon === platform && block.audienceCount !== undefined);
            return account?.audienceCount === undefined ? [] : [{platform,label,count:account.audienceCount}];
          });
          return <article className="card stack" key={application.creator_id}>
            <div className="row between">
              <h3><Link href={'/'+application.creator_username}>@{application.creator_username}</Link></h3>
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
            {canSelect && !application.selected && <form action={selectCreator}>
              <input type="hidden" name="campaign" value={project.id}/>
              <input type="hidden" name="applicant" value={application.creator_id}/>
              <PendingSubmit className="button secondary" pendingLabel="Selecting…">Select creator</PendingSubmit>
            </form>}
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
