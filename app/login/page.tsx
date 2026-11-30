import Link from 'next/link';
import { configured } from '@/lib/supabase';
import { usernameSchema } from '@/lib/site';
import { signIn } from './actions';

const messages: Record<string,string> = {
  credentials: 'Check your email and password and try again.',
  password: 'Enter a password. New passwords need at least 8 characters.',
  'signup-failed': 'The account could not be created. Try again or sign in if you already have an account.',
  confirm: 'Check your inbox to confirm your email before signing in.',
  sent: 'Check your inbox for your sign-in link. Open it in this browser.',
  google: 'Google sign-in is unavailable.',
  email: 'Enter a valid email address.',
  failed: 'Sign-in could not start. Try again shortly.',
  expired: 'This sign-in link is invalid or expired. Request a new one.',
};
export default async function Login({searchParams}:{searchParams:Promise<{status?:string;username?:string;mode?:string;workspace?:string}>}) {
  const {status,username,mode,workspace} = await searchParams;
  const sponsor = workspace === 'sponsor';
  const preferred = sponsor ? undefined : usernameSchema.safeParse(username).data;
  const signingUp = mode === 'signup';
  const switchParams = new URLSearchParams();
  if (sponsor) switchParams.set('workspace','sponsor');
  if (preferred) switchParams.set('username', preferred);
  if (!signingUp) switchParams.set('mode', 'signup');
  return <main className="shell narrow"><div className="card stack">
    <p className="eyebrow">{sponsor ? "Sponsor workspace" : "Creator workspace"}</p><h1>{sponsor ? "Hire a creator" : "Make it yours."}</h1>{preferred && <p>creostats.com/{preferred}</p>}
    {!configured ? <p>Set the Supabase values in .env.local to enable account sign-in.</p> : <>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    <form action={signIn} className="stack">{sponsor && <input type="hidden" name="workspace" value="sponsor"/>}<input type="hidden" name="username" value={preferred ?? ''}/><label>Email<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><input type="hidden" name="mode" value={signingUp ? 'signup' : 'signin'}/>
      <label>Password<input name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'} minLength={signingUp ? 8 : undefined} maxLength={256} required/></label>
      <button className="button">{signingUp ? 'Create account' : 'Sign in'}</button>
    </form>
    <Link href={'/login?' + switchParams}>{signingUp ? 'Already have an account? Sign in' : 'New to CreoStats? Create an account'}</Link>
    <form action={signIn}>{sponsor && <input type="hidden" name="workspace" value="sponsor"/>}<input type="hidden" name="username" value={preferred ?? ''}/><button className="button secondary" name="provider" value="google">Continue with Google</button></form>
    </>}
  </div></main>;
}
