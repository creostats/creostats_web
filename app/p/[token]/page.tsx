import { notFound } from 'next/navigation';
import { db, configured } from '@/lib/supabase';
import { CreatorPreview } from '@/app/example/preview/creator-preview';

export const metadata = {
  title: 'Creator page preview',
  robots: { index: false, follow: false },
};

export default async function ShortCreatorPreview({params}:{params:Promise<{token:string}>}) {
  const {token} = await params;
  if (!configured || !/^[A-Za-z0-9_-]{16}$/.test(token)) notFound();
  const client = await db();
  const {data,error} = await client.rpc('read_creator_preview',{preview_token:token});
  if (error) throw new Error('Could not load the creator preview.');
  if (!data) notFound();
  return <CreatorPreview profile={data}/>;
}
