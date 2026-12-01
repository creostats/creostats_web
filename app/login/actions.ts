'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { usernameSchema } from '@/lib/site';
import { configured, db, origin } from '@/lib/supabase';
import { codeRequestCookie, readCodeRequest, type CodeRequest } from './code-state';

export async function signIn(form: FormData) {
  const sponsor = form.get('workspace') === 'sponsor';
  if (!configured) redirect(sponsor ? '/login?status=setup&workspace=sponsor' : '/login?status=setup');
  const client = await db();
  const username = sponsor ? undefined : usernameSchema.safeParse(form.get('username')).data;
  const callback = new URL('/auth/callback', origin);
  const jar = await cookies();
  if (username) {
    jar.set('linkcreova_claim', username, {
      httpOnly: true, sameSite: 'lax', secure: callback.protocol === 'https:', path: '/', maxAge: 3600,
    });
  } else {
    jar.delete('linkcreova_claim');
  }
  if (sponsor) {
    jar.set('linkcreova_workspace','sponsor',{httpOnly:true,sameSite:'lax',secure:callback.protocol === 'https:',path:'/',maxAge:3600});
  } else {
    jar.delete('linkcreova_workspace');
  }
  const signingUp = form.get('mode') === 'signup';
  const statusUrl = (status: string) =>
    '/login?' + new URLSearchParams({status, ...(form.get('provider') !== 'google' ? {method:'password'} : {}), ...(sponsor ? {workspace:'sponsor'} : {}), ...(username ? {username} : {}), ...(signingUp ? {mode: 'signup'} : {})});
  if (form.get('provider') === 'google') {
    const {data,error} = await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback.href}});
    if (error || !data.url) redirect(statusUrl('google'));
    redirect(data.url);
  }
  const email = z.email().safeParse(form.get('email'));
  if (!email.success) redirect(statusUrl('email'));
  const password = form.get('password');
  if (typeof password !== 'string' || !password || password.length > 256 || (signingUp && password.length < 8)) {
    redirect(statusUrl('password'));
  }

  if (signingUp) {
    const {data,error} = await client.auth.signUp({
      email:email.data,
      password,
      options:{emailRedirectTo:callback.href},
    });
    if (error) redirect(statusUrl('signup-failed'));
    if (!data.session) redirect(statusUrl('confirm'));
  } else {
    const {error} = await client.auth.signInWithPassword({email:email.data,password});
    if (error) redirect(statusUrl(error.code === 'email_not_confirmed' ? 'confirm' : 'credentials'));
  }

  jar.delete('linkcreova_claim');
  jar.delete('linkcreova_workspace');
  jar.delete(codeRequestCookie);
  if (sponsor) redirect('/dashboard/sponsor');
  redirect(username ? '/dashboard?' + new URLSearchParams({username}) : '/dashboard');
}
type LoginIntent = Pick<CodeRequest,'sponsor'|'username'|'signup'>;

function codeUrl(intent:LoginIntent,status:string,enterCode=false) {
  const params = new URLSearchParams({status});
  if (enterCode) params.set('step','code');
  if (intent.signup) params.set('mode','signup');
  if (intent.sponsor) params.set('workspace','sponsor');
  else if (intent.username) params.set('username',intent.username);
  return '/login?'+params;
}

async function deliverCode(request:CodeRequest,resend=false) {
  if (!configured) redirect(codeUrl(request,'setup'));
  const client = await db();
  const {error} = await client.auth.signInWithOtp({
    email:request.email,
    options:{shouldCreateUser:true,emailRedirectTo:new URL('/auth/callback',origin).href},
  });
  if (error) {
    const limited = error.status === 429 || error.code === 'over_email_send_rate_limit';
    redirect(codeUrl(request,limited ? 'code-rate' : 'code-send-failed',resend));
  }
  const jar = await cookies();
  jar.set(codeRequestCookie,JSON.stringify(request),{
    httpOnly:true,sameSite:'lax',secure:new URL(origin).protocol === 'https:',path:'/',maxAge:3600,
  });
  if (request.username) {
    jar.set('linkcreova_claim',request.username,{
      httpOnly:true,sameSite:'lax',secure:new URL(origin).protocol === 'https:',path:'/',maxAge:3600,
    });
  } else jar.delete('linkcreova_claim');
  if (request.sponsor) {
    jar.set('linkcreova_workspace','sponsor',{
      httpOnly:true,sameSite:'lax',secure:new URL(origin).protocol === 'https:',path:'/',maxAge:3600,
    });
  } else jar.delete('linkcreova_workspace');
  redirect(codeUrl(request,'code-sent',true));
}

export async function sendLoginCode(form:FormData) {
  const sponsor = form.get('workspace') === 'sponsor';
  const username = sponsor ? undefined : usernameSchema.safeParse(form.get('username')).data;
  const email = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(form.get('email'));
  const intent = {sponsor,username,signup:form.get('mode') === 'signup'};
  if (!email.success) redirect(codeUrl(intent,'email'));
  await deliverCode({email:email.data,...intent});
}

export async function resendLoginCode() {
  const request = await readCodeRequest();
  if (!request) redirect('/login?status=code-session');
  await deliverCode(request,true);
}

export async function verifyLoginCode(form:FormData) {
  const request = await readCodeRequest();
  if (!request || !configured) redirect('/login?status=code-session');
  const token = z.string().trim().regex(/^[0-9]{6,10}$/).safeParse(form.get('code'));
  if (!token.success) redirect(codeUrl(request,'code-format',true));
  const client = await db();
  const {data,error} = await client.auth.verifyOtp({email:request.email,token:token.data,type:'email'});
  if (error || !data.session) {
    redirect(codeUrl(request,error?.status === 429 ? 'code-rate' : 'code-invalid',true));
  }
  const jar = await cookies();
  jar.delete(codeRequestCookie);
  jar.delete('linkcreova_claim');
  jar.delete('linkcreova_workspace');
  if (request.sponsor) redirect('/dashboard/sponsor');
  redirect(request.username ? '/dashboard?'+new URLSearchParams({username:request.username}) : '/dashboard');
}
