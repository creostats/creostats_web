import Link from 'next/link';
import { requireCreatorSession } from '@/lib/supabase';
import { parseSite } from '@/lib/site';
import { sponsorBudgetText } from '@/lib/sponsor';
import { applyCampaign } from './actions';

const messages:Record<string,string> = {
  'sponsor-only':'Campaign posting is available to approved sponsors.',
  posted:'Campaign published.', applied:'Application sent. The listed Pitches were used.',
  balance:'You do not have enough Pitches for this campaign.', duplicate:'You already applied to this campaign.',
  creator:'Create your creator website before applying.', closed:'This campaign is closed.',
  invalid:'Check the required fields.', failed:'Something went wrong. Try again.',
};

export default async function Sponsors({searchParams}:{searchParams:Promise<{status?:string;deal?:string}>}) {
  const {client,user} = await requireCreatorSession();
  const {status,deal} = await searchParams;
  const filter = deal === 'paid' || deal === 'barter' ? deal : 'all';
  const [campaigns,balance,applications,selections,creator] = await Promise.all([
    client.rpc('open_sponsor_briefs').order('created_at',{ascending:false}),
    client.rpc('creator_connect_wallet').maybeSingle<{monthly:number;purchased:number}>(),
    client.from('sponsor_applications').select('opportunity_id,creator_id').eq('creator_id',user.id),
    client.rpc('selected_sponsor_contacts'),
    client.from('creator_sites').select('username').eq('owner_id',user.id).maybeSingle(),
  ]);
  const mine = (applications.data ?? []).filter(row=>row.creator_id === user.id);
  const briefs = (campaigns.data ?? []) as Array<{
    id:string;title:string;brief:string;budget:string;budget_per_creator_inr:number|null;
    creators_needed:number;deal_type:'paid'|'barter';connect_cost:number;
  }>;
  const available = briefs.filter(row=>filter === 'all' || row.deal_type === filter);
  const published = creator.data && (available.length || mine.length)
    ? await client.from('published_sites').select('content').eq('username',creator.data.username).maybeSingle()
    : null;
  const profile = parseSite(published?.data?.content);
  const missingContacts = [!profile?.contact && 'business email', !profile?.contactWhatsApp && 'WhatsApp number'].filter(Boolean);
  const remaining = balance.data ? balance.data.monthly + balance.data.purchased : null;
  const selectedProjects = (selections.data ?? []) as Array<{
    project_id:string;title:string;brand:string;budget:string;budget_per_creator_inr:number|null;contact_email:string|null;
  }>;

  return <main className="shell narrow stack workspace-surface">
    <nav className="row"><Link href="/dashboard">Creator dashboard</Link><Link href="/dashboard/sponsor">Sponsor dashboard</Link></nav>
    <div className="row between"><h1>Sponsors</h1><strong>{remaining ?? '—'} Pitches</strong></div>
    <div className="row between">
      <p>{balance.data ? balance.data.monthly+' monthly + '+balance.data.purchased+' purchased' : 'Connect balance unavailable'}</p>
      <Link className="button" href="/dashboard/sponsors/pitches">Buy Pitches</Link>
    </div>
    <p>Pitches are credits for applying to sponsorships. Your 10 monthly Pitches reset on the 1st at midnight IST and are used first. Purchased Pitches carry over. Each campaign shows its application cost.</p>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    {(campaigns.error || applications.error || balance.error || selections.error) && <p role="alert">Some sponsorship information could not load.</p>}
    {published && !published.error && missingContacts.length > 0 && <aside className="card stack">
      <p>Add your {missingContacts.join(' and ')} and publish your profile so sponsors can reach you about your applications.</p>
      <div><Link className="button secondary" href="/dashboard?section=contact">Add contact details</Link></div>
    </aside>}
    {!!selectedProjects.length && <section className="stack" aria-labelledby="selected-sponsor-projects">
      <h2 id="selected-sponsor-projects">Projects you were selected for</h2>
      {selectedProjects.map(project=><article className="card stack" key={project.project_id}>
        <h3>{project.title}</h3>
        <p>{project.brand} · {sponsorBudgetText(project.budget_per_creator_inr,project.budget)}</p>
        {project.contact_email && <p>Email the sponsor at <a href={'mailto:'+encodeURIComponent(project.contact_email).replace(/%40/g,'@')}>{project.contact_email}</a>.</p>}
      </article>)}
    </section>}
    <section className="stack">
      <div className="row between"><h2>Open campaigns</h2><Link href="/dashboard/invoices">Generate invoice</Link></div>
      <nav className="row" aria-label="Campaign type">
        {(['all','paid','barter'] as const).map(type=><Link key={type} className="button secondary" aria-current={filter === type ? 'page' : undefined}
          href={type === 'all' ? '/dashboard/sponsors' : '/dashboard/sponsors?deal='+type}>
          {type === 'all' ? 'All' : type === 'paid' ? 'Paid' : 'Barter'}
        </Link>)}
      </nav>
      {!available.length && !campaigns.error && <p>{filter === 'all' ? 'No open campaigns yet.' : 'No open '+filter+' campaigns yet.'}</p>}
      {available.map(campaign=><article className="card stack" key={campaign.id}>
        <p className="eyebrow">Verified sponsor</p><h3>{campaign.title}</h3>
        <p className="preserve">{campaign.brief}</p><strong>{campaign.deal_type === 'barter' ? 'Barter offer' : 'Paid budget'} · {sponsorBudgetText(campaign.budget_per_creator_inr,campaign.budget)}</strong>
        <p>Looking for {campaign.creators_needed} {campaign.creators_needed === 1 ? "creator" : "creators"} · {campaign.connect_cost} Pitches to apply</p>
        {mine.some(row=>row.opportunity_id === campaign.id) ? <p>Application sent</p> :
          <form className="stack" action={applyCampaign}>
            <input type="hidden" name="opportunity" value={campaign.id}/>
            <label>Your proposal<textarea name="pitch" required maxLength={1500} rows={3}/></label>
            <div><button className="button" disabled={remaining === null || remaining < campaign.connect_cost}>Apply · {campaign.connect_cost} Pitches</button></div>
          </form>}
      </article>)}
    </section>
  </main>;
}
