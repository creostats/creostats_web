'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { usernameSchema } from '@/lib/site';
import { configured, db, origin } from '@/lib/supabase';
import { codeRequestCookie, readCodeRequest, type CodeRequest } from './code-state';

type LoginIntent = Pick<CodeRequest,'sponsor'|'username'>;

function loginUrl(intent:LoginIntent,status:string,mode?:'signup'|'code') {
  const params = new URLSearchParams({status});
  if (mode === 'signup') params.set('mode','signup');
  if (mode === 'code') params.set('step','code');
  if (intent.sponsor) params.set('workspace','sponsor');
  else if (intent.username) params.set('username',intent.username);
  return '/login?'+params;
}

async function requestVerification(request:CodeRequest,status:string):Promise<never> {
  const jar = await cookies();
  jar.set(codeRequestCookie,JSON.stringify(request),{
    httpOnly:true,sameSite:'lax',secure:new URL(origin).protocol === 'https:',path:'/',maxAge:3600,
  });
  redirect(loginUrl(request,status,'code'));
}

async function enterWorkspace(intent:LoginIntent):Promise<never> {
  const jar = await cookies();
  jar.delete(codeRequestCookie);
  jar.delete('linkcreova_claim');
  jar.delete('linkcreova_workspace');
  if (intent.sponsor) redirect('/dashboard/sponsor');
  redirect(intent.username ? '/dashboard?'+new URLSearchParams({username:intent.username}) : '/dashboard');
}

export async function signIn(form:FormData) {
  const sponsor = form.get('workspace') === 'sponsor';
  const username = sponsor ? undefined : usernameSchema.safeParse(form.get('username')).data;
  const intent = {sponsor,username};
  const signingUp = form.get('mode') === 'signup';
  const mode = signingUp ? 'signup' : undefined;
  if (!configured) redirect(loginUrl(intent,'setup',mode));

  const email = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(form.get('email'));
  if (!email.success) redirect(loginUrl(intent,'email',mode));
  const password = z.string().min(signingUp ? 8 : 1).max(256).safeParse(form.get('password'));
  if (!password.success) redirect(loginUrl(intent,signingUp ? 'signup-password' : 'password',mode));

  const client = await db();
  if (signingUp) {
    const {data,error} = await client.auth.signUp({email:email.data,password:password.data});
    if (error) redirect(loginUrl(intent,error.status === 429 ? 'rate' : 'signup-failed',mode));
    if (data.session) {
      await client.auth.signOut({scope:'local'});
      redirect(loginUrl(intent,'setup',mode));
    }
    await requestVerification({...intent,email:email.data},'code-sent');
  }

  const {error} = await client.auth.signInWithPassword({email:email.data,password:password.data});
  if (error?.status === 429) redirect(loginUrl(intent,'rate'));
  if (error?.code === 'email_not_confirmed') await requestVerification({...intent,email:email.data},'confirm');
  if (error) redirect(loginUrl(intent,'credentials'));
  await enterWorkspace(intent);
}

export async function resendSignupCode() {
  const request = await readCodeRequest();
  if (!request || !configured) redirect('/login?status=code-session');
  const client = await db();
  const {error} = await client.auth.resend({type:'signup',email:request.email});
  if (error) redirect(loginUrl(request,error.status === 429 ? 'rate' : 'code-send-failed','code'));
  redirect(loginUrl(request,'code-sent','code'));
}

export async function verifySignupCode(form:FormData) {
  const request = await readCodeRequest();
  if (!request || !configured) redirect('/login?status=code-session');
  const token = z.string().trim().regex(/^[0-9]{6}$/).safeParse(form.get('code'));
  if (!token.success) redirect(loginUrl(request,'code-format','code'));
  const client = await db();
  const {data,error} = await client.auth.verifyOtp({email:request.email,token:token.data,type:'signup'});
  if (error || !data.session) redirect(loginUrl(request,error?.status === 429 ? 'rate' : 'code-invalid','code'));
  await enterWorkspace(request);
}
