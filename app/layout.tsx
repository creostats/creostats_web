import type { Metadata } from 'next';
import Link from 'next/link';
import { policyLinks } from '@/components/policy-page';
import { WorkspacePicker } from '@/components/workspace-picker';
import { GoogleTagManager } from '@/components/google-tag-manager';
import { origin } from '@/lib/supabase';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/roboto-condensed';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/700.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/700.css';
import '@fontsource/dancing-script/400.css';
import '@fontsource/dancing-script/700.css';
import '@fontsource/pacifico/400.css';
import '@fontsource/archivo-black/400.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource-variable/noto-sans-devanagari';
import '@fontsource-variable/noto-sans-tamil';
import '@fontsource-variable/noto-sans-telugu';
import '@fontsource-variable/noto-sans-bengali';
import './styles.css';

const searchConsole = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const siteDescription = 'Build a creator website, sell digital products, share your media kit, and find brand partnerships on CreoStats.';

export const metadata:Metadata = {
  metadataBase:new URL(origin),
  applicationName:'CreoStats',
  icons:{icon:{url:'/creostats-logo.png',type:'image/png',sizes:'128x128'}},
  openGraph:{siteName:'CreoStats',type:'website',title:'CreoStats',description:siteDescription},
  verification:searchConsole ? {google:searchConsole} : undefined,
  title:{default:'CreoStats · Create. Connect. Earn.',template:'%s · CreoStats'},
  description:siteDescription,
};

export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>
    <header className="topbar no-print"><nav className="shell nav-inner" aria-label="Main navigation">
      <Link className="logo" href="/"><img className="logo-icon" src="/creostats-logo.png" width={40} height={40} alt=""/>CreoStats<span>.</span></Link>
      <div className="nav-links"><Link href="/#features">Features</Link><Link href="/#pricing">Pricing</Link></div>
      <WorkspacePicker/>
    </nav></header>
    {children}
    <GoogleTagManager/>
    <footer className="footer no-print">
      <Link className="creator-footer-link" href="/">creostats.com</Link>
      <div className="shell row between default-footer-content">
      <strong>CreoStats</strong>
      <nav className="row footer-policy-links" aria-label="Policies and contact">
        {policyLinks.map(({href,label})=><Link key={href} href={href}>{label}</Link>)}
      </nav>
    </div></footer>
  </body></html>;
}
