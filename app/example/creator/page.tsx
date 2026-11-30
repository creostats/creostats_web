import type { Metadata } from 'next';
import { SiteCard } from '@/components/site-card';
import { exampleCreator } from '@/lib/example-creator';

export const metadata: Metadata = {
  title: 'Julie | Creator page example',
  robots: { index: false, follow: false },
};

export default function CreatorExample() {
  return <main className="shell narrow stack public-creator-page">
    <p className="eyebrow">Example creator page</p>
    <SiteCard site={exampleCreator} avatarSrc="/profile-art/juli.webp"/>
  </main>;
}
