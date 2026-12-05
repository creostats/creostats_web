import type { Metadata } from 'next';
import { CreatorPreview } from './creator-preview';

export const metadata: Metadata = {
  title: 'Creator page preview',
  robots: { index: false, follow: false },
};

export default function PreviewPage() {
  return <CreatorPreview/>;
}
