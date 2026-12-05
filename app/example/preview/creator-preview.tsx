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

export function CreatorPreview({profile}:{profile?:Record<string,string>}) {
  const hash = useSyncExternalStore(subscribe,()=>window.location.hash,()=>null);
  const fields = new URLSearchParams(profile ?? hash?.slice(1));
  const contact = z.email().max(160).safeParse(fields.get('contact')).data;
  const handle = fields.get('instagram') ?? '';
  const instagram = /^[A-Za-z0-9._]{1,30}$/.test(handle) && handle !== '.' && handle !== '..'
    ? 'https://www.instagram.com/'+handle+'/' : undefined;
  const count = fields.get('followers') ?? '';
  const followers = /^\d{1,10}$/.test(count) && Number(count) <= 1000000000 ? Number(count) : undefined;
  const site = siteSchema.safeParse({
    name:fields.get('name'),
    bio:fields.get('bio') ?? '',
    category:'Lifestyle',
    headline:'',
    theme:exampleCreator.theme,
    headerLayout:exampleCreator.headerLayout,
    headerPreset:exampleCreator.headerPreset,
    discoverable:false,
    blocks:instagram ? [{
      id:'95d28550-3c4c-44cf-8790-fd33eba58713',
      kind:'link',
      icon:'instagram',
      title:'Instagram',
      content:instagram,
      hidden:false,
      audienceCount:followers,
    }] : [],
    contact:'',
    kit:'',
  });

  return <main className="shell narrow stack public-creator-page">
    {site.success ? <SiteCard site={site.data} previewSocialLinks store={<>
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
