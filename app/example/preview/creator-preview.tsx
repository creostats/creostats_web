'use client';

import { Mail } from 'lucide-react';
import { z } from 'zod';
import { useSyncExternalStore } from 'react';
import { SiteCard } from '@/components/site-card';
import { exampleCreator } from '@/lib/example-creator';
import { siteSchema } from '@/lib/site';

function subscribe(onChange:()=>void) {
  window.addEventListener('hashchange',onChange);
  return ()=>window.removeEventListener('hashchange',onChange);
}

export function CreatorPreview() {
  const hash = useSyncExternalStore(subscribe,()=>window.location.hash,()=>null);
  const fields = new URLSearchParams(hash?.slice(1));
  const contact = z.email().max(160).safeParse(fields.get('contact')).data;
  const site = siteSchema.safeParse({
    name:fields.get('name'),
    bio:fields.get('bio') ?? '',
    category:'Lifestyle',
    headline:'',
    theme:exampleCreator.theme,
    headerLayout:exampleCreator.headerLayout,
    headerPreset:exampleCreator.headerPreset,
    discoverable:false,
    blocks:[],
    contact:'',
    kit:'',
  });

  return <main className="shell narrow stack public-creator-page">
    {site.success ? <SiteCard site={site.data} store={<>
      <section className="profile-offer creator-preview-thanks stack">
        <h3>Thank you for stopping by!</h3>
        <p>I appreciate you taking the time to visit my page.</p>
      </section>
      <section className="profile-contact stack">
        <h3>Work with me</h3>
        {contact ? <div className="profile-contact-actions">
          <a className="profile-link" data-method="email" href={'mailto:'+encodeURIComponent(contact).replace(/%40/g,'@')}>
            <Mail size={18} aria-hidden="true"/><span style={{overflowWrap:'anywhere'}}>{contact}</span>
          </a>
        </div> : <p>Brand partnerships and collaborations.</p>}
      </section>
    </>}/> : <p>{hash === null ? 'Loading preview…' : 'This preview link is incomplete.'}</p>}
  </main>;
}
