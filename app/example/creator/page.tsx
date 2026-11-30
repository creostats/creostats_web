import type { Metadata } from 'next';
import { ExampleCreatorCard } from '@/components/example-creator-card';

export const metadata: Metadata = {
  title: 'Aanya Sharma | Creator page example',
  robots: { index: false, follow: false },
};

export default function CreatorExample() {
  return <main className="shell narrow stack public-creator-page">
    <p className="eyebrow">Example creator page</p>
    <ExampleCreatorCard/>
  </main>;
}
