import { cache } from 'react';
import { configured, db } from './supabase';
import { parseSite, usernameSchema } from './site';

export const loadSite = cache(async (username:string) => {
  if (!configured || !usernameSchema.safeParse(username).success) return null;
  const client = await db();
  const {data,error} = await client.from('published_sites').select('content').eq('username',username).maybeSingle();
  if (error) throw new Error('Published site could not load.');
  return parseSite(data?.content);
});
