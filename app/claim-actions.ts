'use server';

import { configured, db } from '@/lib/supabase';

export async function checkCreatorUsername(candidate: string) {
  if (!configured || typeof candidate !== 'string' || !/^[a-z][a-z0-9-]{2,29}$/.test(candidate)) return null;
  try {
    const client = await db();
    const {data,error} = await client.rpc('creator_username_available',{candidate});
    return !error && typeof data === 'boolean' ? data : null;
  } catch {
    return null;
  }
}
