import Link from 'next/link';
import { PendingSubmit } from '@/components/pending-submit';
import { requireCreatorSession } from '@/lib/supabase';
import { sponsorBriefMaxLength, sponsorBudgetText } from '@/lib/sponsor';
import { signOut } from '../actions';
import { ProjectTermsFields } from './project-terms-fields';
import { postCampaign, requestSponsorVerification } from './actions';

const messages:Record<string,string> = {
  'verification-invalid':'Enter your brand name and a valid HTTPS website.',
  'verification-pending':'A verification request is already pending.',
  'verification-sent':'Verification requested. Check this dashboard for your status.',
  'sponsor-only':'Get your sponsor account verified before publishing a brief.',
  posted:'Project brief published.',
  'applications-closed':'Applications closed.',
  'creator-selected':'Creator selected. They can now see your contact details in their workspace.',
  'budget-invalid':'Enter at least INR 500 per creator for a paid project, or describe your barter offer.',
  'selection-failed':'This creator could not be selected. Check whether the project is still open.',
  invalid:'Check the required fields.',
  failed:'We could not save the change. Try again.',
};

export default async function SponsorDashboard({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const {client,user} = await requireCreatorSession('sponsor',{offerSignup:true});
  const {status} = await searchParams;
  const [access,verification,campaigns] = await Promise.all([
    client.from('sponsor_access').select('user_id').eq('user_id',user.id).maybeSingle(),
    client.from('sponsor_verification_requests').select('brand,website,status')
      .eq('owner_id',user.id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1).maybeSingle(),
    client.from('sponsor_opportunities').select('id,brand,title,budget,budget_per_creator_inr,creators_needed,open,sponsor_applications(count)')
      .eq('sponsor_id',user.id).order('created_at',{ascending:false}),
  ]);
  for (const [name,error] of [['access',access.error],['verification',verification.error],['projects',campaigns.error]] as const) {
    if (error) console.error('Sponsor workspace query failed', {query:name,code:error.code});
  }
  const verified = Boolean(access.data);
  const request = verification.data;
  const requestsReady = !verification.error && !access.error;
  const canRequest = requestsReady && !verified && request?.status !== 'pending';
  return <main className="shell narrow stack workspace-surface">
    <nav className="row between" aria-label="Sponsor workspace">
      <Link href="/">Home</Link>
      <form action={signOut}><button className="button secondary">Sign out</button></form>
    </nav>
    <h1>Sponsor dashboard</h1>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    <section className="card stack" aria-labelledby="sponsor-verification">
      <div className="row between">
        <h2 id="sponsor-verification">Sponsor verification</h2>
        {requestsReady && <strong>{verified ? 'Verified' : request?.status === 'pending' ? 'In review' : request?.status === 'rejected' ? 'Needs resubmission' : 'Unverified'}</strong>}
      </div>
      {!requestsReady && <p role="alert">Verification status is temporarily unavailable.</p>}
      {canRequest && <form className="stack" action={requestSponsorVerification}>
        <p>Submit your brand details for review so you can publish project briefs.</p>
        <label>Brand name<input name="brand" maxLength={80} required defaultValue={request?.brand}/></label>
        <label>Brand website<input name="website" type="url" maxLength={500} placeholder="https://example.com" required defaultValue={request?.website}/></label>
        <div><PendingSubmit pendingLabel="Submitting request…">Request verification</PendingSubmit></div>
      </form>}
      {!verified && request?.status === 'pending' && <p>Your brand is being reviewed. Once approved, you can publish project briefs here.</p>}
    </section>
    {verified && <section className="card stack" aria-labelledby="post-sponsor-project">
      <h2 id="post-sponsor-project">Post a project</h2>
      <form className="stack" action={postCampaign}>
        <label>Brand<input name="brand" maxLength={80} required defaultValue={request?.brand}/></label>
        <label>Project title<input name="title" maxLength={100} placeholder="Creator for a skincare launch" required/></label>
        <ProjectTermsFields/>
        <fieldset className="stack">
          <legend>Deliverables per creator</legend>
          <div className="row sponsor-project-filters">
            <label>Posts<input name="posts" type="number" min={0} max={999} step={1} defaultValue={0}/></label>
            <label>Stories<input name="stories" type="number" min={0} max={999} step={1} defaultValue={0}/></label>
            <label>Reels<input name="reels" type="number" min={0} max={999} step={1} defaultValue={0}/></label>
          </div>
        </fieldset>
        <label>Campaign brief
          <textarea name="brief" rows={5} maxLength={sponsorBriefMaxLength} placeholder="Describe the platform, timeline, and creator you are looking for." required/>
          <small>Keep your brand name and contact details out of the public title and brief. Selected creators get your contact email.</small>
        </label>
        <label>Contact email
          <input type="email" name="contact_email" maxLength={254} defaultValue={user.email} required/>
          <small>Only the creators you select can see this email in their workspace.</small>
        </label>
        <div><PendingSubmit pendingLabel="Publishing brief…">Publish project brief</PendingSubmit></div>
      </form>
    </section>}
    <section className="stack" aria-labelledby="sponsor-projects">
      <h2 id="sponsor-projects">Your projects</h2>
      {campaigns.error ? <p role="alert">Your projects could not load.</p> : <>
        {!campaigns.data?.length && <p>No project briefs published yet.</p>}
        {campaigns.data?.map(project=><article className="card stack" key={project.id}>
          <div className="row between">
            <h3><Link href={'/dashboard/sponsor/projects/'+project.id}>{project.title}</Link></h3>
            <strong>{project.open ? 'Open' : 'Closed'}</strong>
          </div>
          <p>{project.brand} · {sponsorBudgetText(project.budget_per_creator_inr,project.budget)} · {project.creators_needed} {project.creators_needed === 1 ? 'spot' : 'spots'}</p>
          <div><Link className="button secondary" href={'/dashboard/sponsor/projects/'+project.id}>View campaign · {project.sponsor_applications[0]?.count ?? 0} applied</Link></div>
        </article>)}
      </>}
    </section>
  </main>;
}
