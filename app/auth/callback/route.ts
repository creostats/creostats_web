import { NextRequest, NextResponse } from 'next/server';
import { configured, db, origin } from '@/lib/supabase';
import { usernameSchema } from '@/lib/site';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const sponsor = request.cookies.get('linkcreova_workspace')?.value === 'sponsor';
  if (configured && code) {
    const client = await db();
    const {error} = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      const destination = new URL(sponsor ? '/dashboard/sponsor' : '/dashboard', origin);
      const username = usernameSchema.safeParse(request.cookies.get('linkcreova_claim')?.value).data;
      if (!sponsor && username) destination.searchParams.set('username', username);
      const response = NextResponse.redirect(destination);
      response.cookies.delete('linkcreova_claim');
      response.cookies.delete('linkcreova_workspace');
      response.cookies.delete('creostats_email_code');
      response.cookies.delete('creostats_signup_code');
      return response;
    }
  }
  return NextResponse.redirect(new URL(sponsor ? '/login?status=expired&workspace=sponsor' : '/login?status=expired', origin));
}
