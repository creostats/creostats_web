import { permanentRedirect } from 'next/navigation';

export default async function LegacyCheckout({searchParams}:{
  searchParams:Promise<{packs?:string;status?:string}>;
}) {
  const {packs,status} = await searchParams;
  const query = new URLSearchParams();
  if (typeof packs === 'string') query.set('packs',packs);
  if (typeof status === 'string') query.set('status',status);
  permanentRedirect('/dashboard/sponsors/pitches'+(query.size ? '?'+query : ''));
}
