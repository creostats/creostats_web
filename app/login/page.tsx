import Link from 'next/link';
import { PendingSubmit } from '@/components/pending-submit';
import { configured } from '@/lib/supabase';
import { usernameSchema } from '@/lib/site';
import { resendSignupCode, signIn, verifySignupCode } from './actions';
import { readCodeRequest } from './code-state';

const messages:Record<string,string> = {
  'password-updated':'Password updated. Sign in with your new password.',
  credentials:'Check your email and password and try again.',
  password:'Enter your password.',
  'signup-password':'Use a password with at least 8 characters.',
  'signup-failed':'The account could not be created. Try a different password or sign in if you already have an account.',
  confirm:'Verify your email to continue. You can request a fresh code below.',
  email:'Enter a valid email address.',
  setup:'Account setup is temporarily unavailable.',
  expired:'That link expired. Sign in with your password or reset it.',
  'code-sent':'If your email needs verification, check your inbox for a code.',
  rate:'Too many attempts. Wait a few minutes before trying again.',
  'code-send-failed':'We couldn’t send a code. Try again in a moment.',
  'code-format':'Enter the six digits from your email.',
  'code-invalid':'That code is incorrect or expired. Try again or request a new code.',
  'code-session':'Start signup again to request a new code.',
};

export default async function Login({searchParams}:{searchParams:Promise<{
  status?:string;username?:string;workspace?:string;step?:string;mode?:string;
}>}) {
  const {status,username,workspace,step,mode} = await searchParams;
  const request = step === 'code' && configured ? await readCodeRequest() : undefined;
  const sponsor = request?.sponsor ?? workspace === 'sponsor';
  const preferred = sponsor ? undefined : request?.username ?? usernameSchema.safeParse(username).data;
  const signup = mode === 'signup';
  const intent = new URLSearchParams();
  if (sponsor) intent.set('workspace','sponsor');
  if (preferred) intent.set('username',preferred);
  const signInUrl = intent.size ? '/login?'+intent : '/login';
  const signupUrl = '/login?'+new URLSearchParams([...intent,['mode','signup']]);
  const title = request ? 'Verify your email' : signup
    ? (sponsor ? 'Create a sponsor account' : 'Create your CreoStats account')
    : (sponsor ? 'Sign in to Sponsor Workspace' : 'Sign in to CreoStats');

  return <main className="shell narrow"><div className="card stack">
    <p className="eyebrow">{sponsor ? 'Sponsor workspace' : 'Creator workspace'}</p>
    <h1>{title}</h1>
    {preferred && <p>creostats.com/{preferred}</p>}
    {sponsor && signup && <p>Sign up to submit your brand for verification and post briefs for creators once approved.</p>}
    {!configured ? <p>Sign-in is temporarily unavailable.</p> : <>
      {status && messages[status] && <p role="status">{messages[status]}</p>}
      {request ? <>
        <p>Enter the six-digit code sent to <strong>{request.email}</strong>.</p>
        <p>Already have an account? <Link href={signInUrl}>Sign in with your password</Link>.</p>
        <form action={verifySignupCode} className="stack">
          <label>Email code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label>
          <div><PendingSubmit pendingLabel="Verifying code…">Verify and continue</PendingSubmit></div>
        </form>
        <div className="row">
          <form action={resendSignupCode}><PendingSubmit className="button secondary" pendingLabel="Sending code…">Resend code</PendingSubmit></form>
          <Link href={signupUrl}>Use a different email</Link>
        </div>
      </> : <>
        <form action={signIn} className="stack">
          {sponsor && <input type="hidden" name="workspace" value="sponsor"/>}
          {preferred && <input type="hidden" name="username" value={preferred}/>}
          {signup && <input type="hidden" name="mode" value="signup"/>}
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
          <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined} maxLength={256} required/></label>
          {signup && <p>Use at least 8 characters. We’ll email you a code to verify your address.</p>}
          <PendingSubmit pendingLabel={signup ? 'Creating account…' : 'Signing in…'}>{signup ? 'Create account' : 'Sign in'}</PendingSubmit>
        </form>
        {signup ? <p>Already have an account? <Link href={signInUrl}>Sign in</Link></p> : <>
          <Link href={sponsor ? "/login/forgot-password?workspace=sponsor" : "/login/forgot-password"}>Forgot password?</Link>
          <p>New to CreoStats? <Link href={signupUrl}>Create an account</Link></p>
        </>}
      </>}
    </>}
  </div></main>;
}
