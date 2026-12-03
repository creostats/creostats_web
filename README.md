# CreoStats

Local implementation of the creator acquisition workflow and external checkout listings. Public routes serve only published snapshots. The authenticated dashboard edits drafts. The database owns username allocation, publication and event recording.

## Setup

1. Use Node 24 and run `npm ci`.
2. Create a Supabase project and apply the SQL files in `supabase/migrations/` in filename order.
3. Copy `.env.example` to `.env.local` and set the project URL, publishable key and site origin.
4. In Supabase Auth, add `http://localhost:3000/auth/callback` and your production callback to the redirect allowlist. Enable email sign-in. Configure password sign-in and email verification as described below.
5. Run `npm run dev` and open http://localhost:3000.

## Routes and permissions

- `/` marketing and product previews.
- `/discover` public directory of published, opted-in profiles.
- `/login` email and password sign-in, signup verification, and password recovery.
- `/dashboard` authenticated creator onboarding, editing, publishing, downloads and basic metrics.
- `/:username` public website. `/:username/media-kit` public printable media kit.
- `/:username/:slug` scoped redirect for published custom links.
- `/dashboard/qr` authenticated website and link QR downloads.
- `/dashboard/store` creator-owned external checkout listings with database-enforced limits of one for Free and five for Pro.
- `/:username/product/:product` public product detail and tracked checkout redirect for published listings on published sites.

## Verification

Run `npm run typecheck` and `npm run build`. With Supabase configured, sign in as two different users. Create a website, change its draft and confirm the public page updates only after publishing. Confirm a second user cannot query or update the first user's draft or read their metrics. Open a public link and check the creator dashboard event totals.

## Deployment

Connect creostats.com to your deployment host, set NEXT_PUBLIC_SITE_URL to https://creostats.com in production, and add https://creostats.com/auth/callback to the Supabase Auth redirect allowlist. Apply the migrations to a dedicated Supabase project, set the three environment variables on a Node-capable Next.js host, and run `npm ci`, `npm run build` and `npm start`. Set the production origin and Auth callback before inviting users.

## Password sign-in and email verification

Before deploying the password-only sign-in screens, configure Supabase Auth:

1. In Authentication > Sign In / Providers > Email, enable Confirm email and set the email OTP length to 6. Disable Google if it was previously enabled.
2. Under Authentication > Emails > Templates > Confirm sign up, use the subject `Verify your CreoStats email` and the body `<p>Your CreoStats verification code is <strong>{{ .Token }}</strong>.</p>`.
3. Under Reset password, use the subject `Your CreoStats password reset code` and the body `<p>Your CreoStats password reset code is <strong>{{ .Token }}</strong>.</p>`.
4. Under Authentication > Rate Limits, review the Token endpoint limit. It covers password sign-ins and refresh requests. Monitor sign-in and refresh errors before tightening it further.

Custom SMTP must be enabled for public email delivery. Existing email-code or Google users without a password can use Forgot password to set one on their existing account.

Test creator and sponsor signup, confirmation, password sign-in, and recovery. Verify Supabase 429 responses show the wait message in the app.

## PayU Hosted Checkout

Apply the platform PayU migration. In a test deployment, configure NEXT_PUBLIC_SITE_URL as that deployment's HTTPS origin, PAYU_MODE=test, PAYU_MERCHANT_KEY and PAYU_MERCHANT_SALT from PayU Test Mode, PAYU_TEST_EMAIL for the CreoStats account allowed to test, and SUPABASE_SECRET_KEY as a server-only Supabase secret. Keep all credentials out of Git and out of NEXT_PUBLIC_ variables.

In PayU, configure the payment success webhook to POST to your deployment's /payments/payu/webhook. The hosted checkout returns to /payments/payu/return. Open Pro or Buy Pitches as the test account, use PayU's test payment method, and verify that CreoStats shows a confirmed test payment without crediting Pro or Pitches. Replay the status check and verify the order is still confirmed.

After website approval and successful testing, configure the live key and salt together with PAYU_MODE=live in production. Set NEXT_PUBLIC_SITE_URL to https://creostats.com and configure the live webhook for that origin. CreoStats verifies capture, transaction ID, and exact amount with PayU before applying entitlements. One-time renewal stays manual. Store purchases use their existing checkout. Manual platform UPI remains a fallback if PayU is unavailable for an account and PLATFORM_UPI_ID is configured.

## Google Analytics and Search Console

The Google Tag Manager container GTM-PP9HTF2S is installed in the app. In that container, add your GA4 Google tag using the web stream's G- Measurement ID and turn off its automatic page view. Add a GA4 event tag named page_view on the creostats_page_view Custom Event trigger. Map the page_title, page_location, and page_referrer data-layer variables to the corresponding event parameters. Leave GA4 Enhanced Measurement off. The app emits this event on the homepage, directory, partner waitlist, and example profile, without URL query strings. Publish the container, then check GA4 Realtime.

For Search Console, add creostats.com as a Domain property and put Google's TXT record in GoDaddy DNS. Then submit https://creostats.com/sitemap.xml in Search Console. If you choose URL-prefix verification with the HTML tag instead, set GOOGLE_SITE_VERIFICATION to the meta tag's content value in Vercel and redeploy.

## Remaining scope

UPI orders, manual verification, private delivery, sponsorship campaigns, sponsor accounts, messaging, moderation, account export and deletion, and advanced analytics require implementation. The current schema covers creator websites, basic events and external checkout listings. The editor supports link, heading and text blocks with manual draft saving. Public analytics event calls require abuse controls before opening the platform to general traffic. Commerce needs an atomic order state machine, private storage and expiring entitlements. Sponsorship needs participant-scoped records. Commercial launch requires content and outreach abuse controls, privacy and legal review, integration testing, and operating procedures. Custom domains and automatic subscription billing remain future functionality.

Optional YouTube subscriber lookup: enable YouTube Data API v3 for your Google project and add an API-restricted key as YOUTUBE_DATA_API_KEY in .env.local or Vercel. Use the creator editor’s Fetch subscriber count button on a YouTube or Shorts link. Paste a channel URL for the lookup. Counts are then saved like manually entered counts and remain editable.

## Creator customization

Apply the creator customization migration before using image uploads. Profiles support PNG, JPEG and WebP images up to 900 KB. Images are stored in the public creator-media bucket so visitors can see them on published pages.

### Pro payment review

Creators open `/dashboard/pro`, pay INR 99 monthly or INR 999 yearly via UPI to `PLATFORM_UPI_ID`, and submit the UTR. Find pending requests in `public.creator_pro_requests` in Supabase. Match the UTR and amount to the credit in the receiving bank or UPI history before approving.

Run the matching command in Supabase SQL Editor with the actual request ID. Approval records the decision and grants or extends Pro in one transaction.

```sql
select public.review_creator_pro_request('<request-id>', 'approved', 9900);
-- Use 99900 for a verified yearly payment.
select public.review_creator_pro_request('<request-id>', 'rejected');
```

### Sponsor verification

Sponsors choose Hire a creator on the homepage, sign in, and submit their brand and website in the sponsor dashboard. Review pending rows in public.sponsor_verification_requests using Supabase. Confirm that the sponsor account represents the brand before approving.

Run the appropriate command in Supabase SQL Editor with the request ID.

```sql
select public.review_sponsor_verification('<request-id>', 'approved');
select public.review_sponsor_verification('<request-id>', 'rejected');
```

Approval grants posting access. Paid briefs require at least INR 500 per creator, a headcount, deliverables, and a private contact email. Barter briefs specify what each creator receives. Applications close when the sponsor fills the requested headcount. Selected creators see the sponsor contact email in their workspace. Creators get 10 monthly Pitches (IST) and spend those first. Paid campaign applications cost 2, 4, 6, 8, 10, or 15 Pitches based on the advertised budget per creator. Barter and older briefs with unstructured budgets cost 2 Pitches. Purchased Pitches carry over.

### Pitch purchase review

Creators buy packs of 2 Pitches for INR 10 per pack through the sponsorship dashboard. Find the pending UTR in public.creator_connect_purchase_requests, verify it against the receiving UPI account, and run the matching command with the request ID and verified amount in paise. For example, INR 10 is 1000 paise.

```sql
select public.review_connect_purchase('<request-id>', 'approved', 1000);
select public.review_connect_purchase('<request-id>', 'rejected');
```

Approved Pro and Pitch purchases share a registry to keep a UTR from being credited twice.

### Partner waitlist

Apply the partner waitlist migration before collecting signups at /partners. The form stores a work email and partner type in public.partner_waitlist. Only operators with database access can read submissions. Send early-access invitations when the partner program opens.

### Auto-updating YouTube media kit

Set YOUTUBE_DATA_API_KEY on the server, add a public YouTube channel link under Links, and enable automatic stats under Media kit before publishing. The public kit reads YouTube data with a one-hour cache. Engagement uses likes and comments divided by views across up to 10 recent public videos with available counts. Instagram, TikTok, and YouTube demographics require provider permissions and account connections.
