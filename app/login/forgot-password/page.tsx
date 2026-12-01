import Link from 'next/link';
import { PendingSubmit } from '@/components/pending-submit';
import { configured } from '@/lib/supabase';
import { requestReset, resetPassword } from './actions';

const messages: Record<string,string> = {
  email:'Enter a valid email address.',
  rate:'Too many attempts. Wait a minute and try again.',
  invalid:'Check the email and code or request a new code.',
  password:'Your passwords must match and be at least 8 characters.',
  update:'We couldn’t update your password. Request a new code and try a different password.',
};

export default async function ForgotPassword({searchParams}:{searchParams:Promise<{step?:string;status?:string;workspace?:string}>}) {
  const {step,status,workspace} = await searchParams;
  const sponsor = workspace === 'sponsor';
  const recoveryUrl = sponsor ? '/login/forgot-password?workspace=sponsor' : '/login/forgot-password';
  const signInUrl = sponsor ? '/login?workspace=sponsor' : '/login';
  const enteringCode = step === 'code';
  return <main className="shell narrow"><div className="card stack">
    <h1>{enteringCode ? 'Set a new password' : 'Forgot password?'}</h1>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    {!configured ? <p>Password recovery is temporarily unavailable.</p> : <>
      {enteringCode && <p>If an account exists for the email you entered, you’ll receive a reset code.</p>}
      <form action={enteringCode ? resetPassword : requestReset} className="stack">
        {sponsor && <input type="hidden" name="workspace" value="sponsor"/>}
        <label>Account email<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
        {enteringCode && <>
          <label>Reset code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label>
          <label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256} required/></label>
          <label>Confirm new password<input name="confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={256} required/></label>
        </>}
        <div><PendingSubmit pendingLabel={enteringCode ? 'Resetting password…' : 'Sending code…'}>{enteringCode ? 'Reset password' : 'Send reset code'}</PendingSubmit></div>
      </form>
      {enteringCode && <Link href={recoveryUrl}>Request a new code</Link>}
    </>}
    <Link href={signInUrl}>Back to sign in</Link>
  </div></main>;
}
