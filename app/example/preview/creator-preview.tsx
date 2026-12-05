'use client';

import { useSyncExternalStore } from 'react';
import { SiteCard } from '@/components/site-card';
import { siteSchema } from '@/lib/site';

function subscribe(onChange:()=>void) {
  window.addEventListener('hashchange',onChange);
  return ()=>window.removeEventListener('hashchange',onChange);
}

export function CreatorPreview() {
  const hash = useSyncExternalStore(subscribe,()=>window.location.hash,()=>null);
  const fields = new URLSearchParams(hash?.slice(1));
  const site = siteSchema.safeParse({
    name:fields.get('name'),
    bio:fields.get('bio') ?? '',
    category:'Lifestyle',
    headline:'',
    theme:'silver-trail',
    discoverable:false,
    blocks:[],
    contact:'',
    kit:'',
  });

  return <main className="shell narrow stack public-creator-page">
    {site.success ? <SiteCard site={site.data} store={<>
      <section className="profile-offer stack">
        <h3>Thank you for stopping by!</h3>
        <p>I appreciate you taking the time to visit my page.</p>
      </section>
      <section className="profile-contact stack">
        <h3>Work with me</h3>
        <p>Brand partnerships and collaborations. Contact details can be added when this page is published.</p>
      </section>
    </>}/> : <p>{hash === null ? 'Loading preview…' : 'This preview link is incomplete.'}</p>}
  </main>;
}
