import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, BarChart3, BriefcaseBusiness, FileText, Link2, MessageCircle, QrCode, Search, Store, Wallet } from 'lucide-react';
import { categories } from '@/lib/site';
import { proFeatures, proPlans, proYearlyComparison, proYearlySavings } from '@/lib/pro';
import { Preview } from './preview';
import { ClaimLink } from './claim-link';

export const metadata:Metadata = {alternates:{canonical:'/'}};

const features = [
  {icon:Link2,title:'Make one link your home',text:'Create a public website with your own username. Drag blocks into place and publish when your page is ready.'},
  {icon:FileText,title:'Share your media kit',text:'Share your portfolio, rates, and audience stats in a printable media kit.', upcoming:true},
  {icon:BarChart3,title:'See what people open',text:'Track visits to your published website and clicks through to your linked work.'},
  {icon:QrCode,title:'Take your link offline',text:'Download your website QR code for event signage, packaging or a portfolio.'},
  {icon:Store,title:'Build your storefront',text:'Showcase digital products, custom work, and bookings on your creator page.'},
  {icon:Wallet,title:'Accept UPI payments',text:'Let customers pay with their UPI app and submit a payment reference for you to verify.'},
  {icon:MessageCircle,title:'Connect on WhatsApp',text:'Let visitors message you from your profile and follow up with customers about their orders.'},
];

export default function Home() {
  return <main className="landing">
    <section className="hero"><div className="shell hero-inner">
      <div className="hero-copy stack"><p className="eyebrow">Create. Connect. Earn.</p>
        <h1>Your entire creator business <em>in one link.</em></h1>
        <p className="lead">Build your website, share your media kit and help brands find your work. Start with a free link you can make your own.</p>
        <ClaimLink/>
        <nav className="hero-discovery" aria-label="Creator discovery and hiring">
          <Link href="/discover"><Search size={17} aria-hidden="true"/>Find creators</Link>
          <Link href="/dashboard/sponsor"><BriefcaseBusiness size={17} aria-hidden="true"/>Hire a creator</Link>
          <Link href="#partners">Brands &amp; Investors</Link>
        </nav>
      </div>
      <Preview/>
    </div></section>
    <section className="shell section stack" id="features"><p className="eyebrow">The creator toolkit</p><h2>A place for everything you make.</h2>
      <div className="tiles">{features.map(({icon:Icon,title,text,upcoming})=><article className="card stack" key={title}><span className="feature-icon"><Icon size={22} aria-hidden="true"/></span><h3>{title}</h3><p>{text}</p>
        {upcoming && <div className="verified-metrics-cue">
          <span><BadgeCheck size={17} aria-hidden="true"/>API-verified metrics <small>Coming soon</small></span>
          <p>Verification for YouTube and Instagram audience metrics is planned.</p>
        </div>}
      </article>)}</div>
    </section>
    <section className="shell section stack"><p className="eyebrow">Discover creators</p><h2>Find creators by what they make.</h2>
      <div className="row">{categories.map(category=><Link className="pill" key={category} href={'/discover?category='+encodeURIComponent(category)}>{category}</Link>)}</div>
    </section>
    <section className="shell section" id="partners">
      <div className="partner-callout">
        <div className="stack"><h2>Brands &amp; Investors</h2>
          <p>Join the priority waitlist for early access to Indian creator partnership opportunities.</p>
        </div>
        <Link className="button secondary" href="/partners">Join the partner waitlist</Link>
      </div>
    </section>
    <section className="shell section stack" id="pricing"><p className="eyebrow">Pricing</p><h2>Start free.</h2>
      <div className="split"><article className="card stack"><h3>Free</h3><p className="price">₹0</p><p>Creator website, themes, media kit, basic analytics and a downloadable website QR code.</p><div><Link className="button" href="/dashboard">Create a website</Link></div></article>
      <article className="card stack"><h3>Pro</h3>
        <p className="price">₹{proPlans.monthly.price} <small>/ month</small></p>
        <p><s>₹{proYearlyComparison.toLocaleString('en-IN')}</s> <strong>₹{proPlans.yearly.price} per year</strong> · Save {proYearlySavings}%</p>
        <p><strong>Everything in Free, plus</strong></p>
        <ul>{proFeatures.map(feature=><li key={feature.name}>{feature.name}</li>)}</ul>
        <div><Link className="button" href="/dashboard/pro">Get Pro</Link></div></article></div>
    </section>
    <section className="shell section stack"><h2>Frequently asked questions</h2>
      <details><summary>Can I edit my website before publishing?</summary><p>Yes. Save your changes as a private draft. The public website updates when you publish.</p></details>
      <details><summary>Can sponsors find my profile?</summary><p>Turn on discovery in your website editor and publish to appear in the public directory.</p></details>
      <details><summary>How do payments work?</summary><p>CreoStats charges no platform sales commission. Link an approved external checkout to a product listing. Your checkout provider handles payment and delivery, and may charge its own fees. Direct UPI with manual verification is planned.</p></details>
    </section>
  </main>;
}
