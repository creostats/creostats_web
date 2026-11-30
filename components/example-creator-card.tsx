import { Store } from 'lucide-react';
import { exampleCreator } from '@/lib/example-creator';
import { SiteCard } from './site-card';

export function ExampleCreatorCard() {
  return <SiteCard site={exampleCreator} avatarSrc="/profile-art/aanya.webp" store={
    <section className="profile-store stack" aria-label="Sample digital product">
      <h3 className="row"><Store size={18} aria-hidden="true"/>Sample product</h3>
      <div className="profile-store-product">
        <img className="profile-store-image" src="/profile-art/notebooks.webp" alt="" loading="lazy"/>
        <span><strong>Monthly Budget Tracker</strong><small>₹299</small></span>
      </div>
    </section>
  }/>;
}
