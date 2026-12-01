import Link from 'next/link';
import { PendingSubmit } from '@/components/pending-submit';
import { requireCreatorSession } from '@/lib/supabase';
import { sponsorBudgetText } from '@/lib/sponsor';
import { signOut } from '../actions';
import { ProjectTermsFields } from './project-terms-fields';
import { closeCampaign, postCampaign, requestSponsorVerification, selectCreator } from './actions';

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
    client.from('sponsor_opportunities').select('id,brand,title,brief,budget,budget_per_creator_inr,creators_needed,deal_type,open,connect_cost,sponsor_applications(creator_id,creator_username,proposal,selected)')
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
        <label>What do you want creators to deliver?
          <textarea name="brief" rows={5} maxLength={2000} placeholder="Describe the deliverables, platform, timeline, and creator you are looking for." required/>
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
        {campaigns.data?.map(project=>{
          const applications = project.sponsor_applications;
          const selected = applications.filter(application=>application.selected).length;
          return <article className="card stack" key={project.id}>
            <div className="row between">
              <h3>{project.title}</h3>
              <strong>{project.open ? 'Open' : selected >= project.creators_needed ? 'Filled' : 'Closed'}</strong>
            </div>
            <p>{project.brand} | {project.deal_type === 'barter' ? 'Barter offer' : 'Paid budget'} | {sponsorBudgetText(project.budget_per_creator_inr,project.budget)}</p>
            <p>{selected} of {project.creators_needed} creators selected · {project.connect_cost} Connects to apply</p>
            <p className="preserve">{project.brief}</p>
            <div className="row between">
              <strong>{applications.length} {applications.length === 1 ? 'application' : 'applications'}</strong>
              {project.open && <form action={closeCampaign}>
                <input type="hidden" name="opportunity" value={project.id}/>
                <button className="button secondary">Close applications</button>
              </form>}
            </div>
            {applications.map(application=><div className="card stack" key={application.creator_id}>
              <div className="row between">
                <Link href={'/'+application.creator_username}>@{application.creator_username}</Link>
                {application.selected && <strong>Selected</strong>}
              </div>
              <p className="preserve">{application.proposal}</p>
              {verified && project.open && !application.selected && selected < project.creators_needed && <form action={selectCreator}>
                <input type="hidden" name="campaign" value={project.id}/>
                <input type="hidden" name="applicant" value={application.creator_id}/>
                <button className="button secondary">Select creator</button>
              </form>}
            </div>)}
          </article>;
        })}
      </>}
    </section>
  </main>;
}
