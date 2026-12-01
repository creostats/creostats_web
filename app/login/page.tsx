import Link from 'next/link';
import { configured } from '@/lib/supabase';
import { usernameSchema } from '@/lib/site';
import { resendLoginCode, sendLoginCode, signIn, verifyLoginCode } from './actions';
import { readCodeRequest } from './code-state';

const messages:Record<string,string> = {
  'password-updated':'Password updated. Sign in with your new password.',
  credentials:'Check your email and password and try again.',
  password:'Enter your password.',
  'signup-failed':'The account could not be created. Try again or sign in.',
  confirm:'Check your inbox to confirm your email before signing in.',
  google:'Google sign-in is unavailable.',
  email:'Enter a valid email address.',
  setup:'Sign-in is temporarily unavailable.',
  expired:'Your sign-in link expired. Request an email code.',
  'code-sent':'Check your inbox for the code.',
  'code-rate':'Too many attempts. Wait a minute before trying again.',
  'code-send-failed':'We couldn’t send a code. Check your email address and try again.',
  'code-format':'Enter the digits from your email.',
  'code-invalid':'That code is incorrect or expired. Try again or request a new code.',
  'code-session':'Request a new code to continue.',
};

export default async function Login({searchParams}:{searchParams:Promise<{
  status?:string;username?:string;workspace?:string;method?:string;step?:string;mode?:string;
}>}) {
  const {status,username,workspace,method,step,mode} = await searchParams;
  const request = step === 'code' && configured ? await readCodeRequest() : undefined;
  const sponsor = request?.sponsor ?? workspace === 'sponsor';
  const preferred = sponsor ? undefined : request?.username ?? usernameSchema.safeParse(username).data;
  const passwordMode = method === 'password' && !request;
  const intent = new URLSearchParams();
  if (sponsor) intent.set('workspace','sponsor');
  if (preferred) intent.set('username',preferred);
  const signup = request?.signup ?? (mode === 'signup' && !passwordMode && !sponsor);
  const signInUrl = intent.size ? '/login?'+intent : '/login';
  const emailUrl = signup ? '/login?'+new URLSearchParams([...intent,['mode','signup']]) : signInUrl;
  const passwordUrl = '/login?'+new URLSearchParams([...intent,['method','password']]);
  const intentFields = <>
    {sponsor && <input type="hidden" name="workspace" value="sponsor"/>}
    {preferred && <input type="hidden" name="username" value={preferred}/>}
  </>;
  return <main className="shell narrow"><div className="card stack">
    <p className="eyebrow">{sponsor ? 'Sponsor workspace' : 'Creator workspace'}</p>
    <h1>{request ? 'Enter your email code' : sponsor ? 'Hire a creator' : signup ? 'Create your CreoStats account' : 'Welcome to CreoStats'}</h1>
    {preferred && <p>creostats.com/{preferred}</p>}
    {!configured ? <p>Sign-in is temporarily unavailable.</p> : <>
      {status && messages[status] && <p role="status">{messages[status]}</p>}
      {request ? <>
        <p>Enter the one-time code sent to <strong>{request.email}</strong>.</p>
        <form action={verifyLoginCode} className="stack">
          <label>Email code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} placeholder="123456" required/></label>
          <div><button className="button">{signup ? 'Verify and continue' : 'Verify and sign in'}</button></div>
        </form>
        <div className="row">
          <form action={resendLoginCode}><button className="button secondary">Resend code</button></form>
          <Link href={emailUrl}>Use a different email</Link>
        </div>
      </> : <>
        <form action={passwordMode ? signIn : sendLoginCode} className="stack">
          {intentFields}
          {signup && <input type="hidden" name="mode" value="signup"/>}
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com"/></label>
          {passwordMode ? <label>Password<input name="password" type="password" autoComplete="current-password" maxLength={256} required/></label>
            : <p>{signup ? 'We’ll email you a one-time code to verify your email.' : 'We’ll email you a one-time code to sign in or create an account.'}</p>}
          <button className="button">{passwordMode ? 'Sign in' : 'Send me a code'}</button>
        </form>
        {signup ? <p>Already have an account? <Link href={signInUrl}>Sign in</Link></p> :
          <Link href={passwordMode ? emailUrl : passwordUrl}>{passwordMode ? 'Use an email code' : 'Use a password instead'}</Link>}
        {passwordMode && <Link href="/login/forgot-password">Forgot password?</Link>}
        <form action={signIn}>{intentFields}<button className="button secondary" name="provider" value="google">Continue with Google</button></form>
      </>}
    </>}
  </div></main>;
}
