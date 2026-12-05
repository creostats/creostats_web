import { InquiryForm } from './inquiry-form';
import { SocialAppLink } from './social-app-link';
import type { CSSProperties } from 'react';
import { FeaturedCards } from './featured-cards';
import { ShareProfile } from './share-profile';
import { youtubeThumbnail } from '@/lib/youtube-thumbnail';
import { Globe, Mail, ShoppingBag, Play, Coffee, Megaphone, Sparkles, Gift, Star, Link2, ContactRound } from 'lucide-react';
import { siDiscord, siPinterest, siReddit, siSnapchat, siThreads, siTwitch, siDribbble, siFacebook, siGithub, siGoogleplay, siInstagram, siTelegram, siTiktok, siWhatsapp, siX, siYoutube, siYoutubeshorts } from 'simple-icons';
import { ProfileMascot } from './profile-mascot';
import { creatorFeaturedCards, defaultChaiAmount, featureKinds, whatsappNumber, linkIcons, linkSlug, headerPresets, profileHeaderLayout, profileMascotsEnabled, profileAnimationStyle, profileFontStack, profileFonts, resolveProfileTypography, themeLayouts, themes, wishlistRetailer, meetingBookingUrl, urlSchema, type Block, type Site } from '@/lib/site';

const brandIcons = {
  youtube: siYoutube,
  shorts: siYoutubeshorts,
  playStore: siGoogleplay,
  instagram: siInstagram,
  whatsapp: siWhatsapp,
  telegram: siTelegram,
  snapchat: siSnapchat,
  threads: siThreads,
  twitch: siTwitch,
  pinterest: siPinterest,
  reddit: siReddit,
  discord: siDiscord,
  github: siGithub,
  dribbble: siDribbble,
  facebook: siFacebook,
  tiktok: siTiktok,
  x: siX,
};
const genericIcons = {website: Globe, email: Mail, shop: ShoppingBag};

export function LinkIcon({icon}:{icon: NonNullable<Site['blocks'][number]['icon']>}) {
  if (icon === 'linkedin') return <span className="linkedin-mark" aria-hidden="true">in</span>;
  if (icon === 'website' || icon === 'email' || icon === 'shop') {
    const Icon = genericIcons[icon];
    return <Icon size={19} aria-hidden="true"/>;
  }
  const brand = brandIcons[icon];
  return <svg width={19} height={19} viewBox="0 0 24 24" aria-hidden="true" data-platform={icon} fill={'#'+brand.hex}><path d={brand.path}/></svg>;
}

const countFormat = new Intl.NumberFormat('en', {notation:'compact', maximumFractionDigits:1});

function isIconLink(block:Block) {
  return block.kind === 'link' && block.icon && !['email','shop'].includes(block.icon);
}

export function SiteCard({site,username,store,avatarSrc,previewBanner,previewSocialLinks}:{site:Site;username?:string;store?:React.ReactNode;avatarSrc?:string;previewBanner?:string;previewSocialLinks?:boolean}) {
  const mascot = profileMascotsEnabled ? site.mascot : undefined;
  const visible = site.blocks.filter(block=>!block.hidden);
  const layout = themeLayouts[site.theme];
  const grouped = ['silver-trail','apricot-glow','sage-cloud'].includes(site.theme);
  const isSocialLink = (block:Block) => isIconLink(block) && (!grouped || block.icon !== 'website');
  const socialLinks = visible.filter(isSocialLink);
  const typography = resolveProfileTypography(site);
  const [background,foreground,accent] = themes[site.theme];
  const mediaRoot = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const mediaUrl = (path:string) => `${mediaRoot}/storage/v1/object/public/creator-media/${path}`;
  const avatar = avatarSrc ?? (mediaRoot && site.iconPath ? mediaUrl(site.iconPath) : undefined);
  const banner = previewBanner ?? (mediaRoot && site.bannerPath ? mediaUrl(site.bannerPath) : undefined);
  const preset = site.headerPreset ? headerPresets[site.headerPreset] : null;
  const uploadMedia = mediaRoot && site.headerPath ? mediaUrl(site.headerPath) : null;
  const headerMedia = uploadMedia ?? (preset && 'src' in preset ? preset.src : null);
  const headerGradient = !uploadMedia && preset && 'gradient' in preset ? preset.gradient : undefined;
  const headerLayout = profileHeaderLayout(site);
  const linksInHeader = layout === 'header-icons';
  const headerVideo = Boolean(uploadMedia) && /\.(mp4|webm)$/.test(site.headerPath ?? '');
  function renderIcons(links:Block[], fullButtons = false) {
    return links.length ? <ul className={fullButtons ? 'social-links full-social-buttons' : 'social-links'} aria-label="Social profiles, websites and apps">
      {links.map(block=>{
        const icon = block.icon!;
        const service = icon === 'website' ? block.title : linkIcons[icon];
        const count = icon === 'playStore' || icon === 'website' ? undefined : block.audienceCount;
        const unit = icon === 'youtube' || icon === 'shorts' ? 'subscribers' : 'followers';
        const label = count === undefined ? service : `${service}, ${count.toLocaleString('en')} ${unit}`;
        const content = <>
          <span className="social-icon"><LinkIcon icon={icon}/></span>
          {fullButtons && <span className="social-name">{service}</span>}
          {count !== undefined && <span className="social-count">{countFormat.format(count)}</span>}
        </>;
        return <li key={block.id}>{username
          ? <SocialAppLink destination={block.content} className="social-link" aria-label={label} href={`/${username}/${linkSlug(block)}`}>{content}</SocialAppLink>
          : previewSocialLinks && urlSchema.safeParse(block.content).success
            ? <SocialAppLink destination={block.content} className="social-link" aria-label={label} href={block.content}>{content}</SocialAppLink>
            : <span className="social-link"><span className="sr-only">{label}</span>{content}</span>}
        </li>;
      })}
    </ul> : null;
  }
  const email = site.contact ? `mailto:${encodeURIComponent(site.contact).replace(/%40/g, '@')}` : undefined;
  const whatsapp = whatsappNumber.safeParse(site.contactWhatsApp);
  const contacts = [
    { label:'Email', href:email, icon:<Mail size={18} aria-hidden="true"/> },
    { label:'WhatsApp', href:whatsapp.success ? `https://wa.me/${whatsapp.data}` : undefined, icon:<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={siWhatsapp.path}/></svg> },
  ].filter(contact => contact.href);
  const featureStyles = {
    video:{icon:Play,tone:'berry',action:'Watch video'},
    support:{icon:Coffee,tone:'forest',action:''},
    shoutout:{icon:Megaphone,tone:'berry',action:'View shoutout'},
    promotion:{icon:Gift,tone:'gold',action:'See promotion'},
    thanks:{icon:Sparkles,tone:'gold',action:''},
    link:{icon:Link2,tone:'ocean',action:'Open link'},
    custom:{icon:Star,tone:'signature',action:'Learn more'},
    inquiry:{icon:Mail,tone:'ocean',action:''},
    meeting:{icon:ContactRound,tone:'ocean',action:'Choose a time'},
    affiliate:{icon:ShoppingBag,tone:'gold',action:'View recommendation'},
  };
  const customCardIcons = {star:Star,link:Link2,gift:Gift,mail:Mail,play:Play,coffee:Coffee,sparkle:Sparkles};
  const featured = creatorFeaturedCards(site).flatMap((card,index)=>{
    if (card.kind === 'none' || card.kind === 'connect') return [];
    const style = featureStyles[card.kind];
    const choice = card.icon ?? 'auto';
    const Icon = choice === 'none' ? null : choice === 'auto' ? style.icon : customCardIcons[choice];
    const chai = card.kind === 'support';
    const amount = card.chaiAmount ?? defaultChaiAmount;
    const cardKey = card.id ?? String(index);
    const target = chai ? (username ? '/' + username + '/support/chai?card=' + cardKey : '#chai') : card.kind === 'meeting' ? meetingBookingUrl.safeParse(card.url).data : card.url;
    const action = card.buttonLabel || (chai ? 'Send a treat · ₹' + amount.toLocaleString('en-IN') : style.action);
    const thumbnail = card.kind === 'video' ? youtubeThumbnail(card.url) : null;
    const image = thumbnail && <img className="featured-video-thumbnail" src={thumbnail} width={480} height={360} loading="lazy" alt=""/>;
    const button = chai && Icon ? <><Icon size={17} aria-hidden="true"/>{action}</> : action;
    return [<li className={chai ? 'featured-tile featured-chai' : 'featured-tile'} key={card.id ?? index} data-size={card.size ?? 'large'} data-no-icon={!Icon && !image || undefined} data-tone={card.tone ?? style.tone} data-align={card.align ?? 'left'} data-surface={card.surface ?? 'soft'} data-custom-card-color={card.cardColor ? true : undefined} style={{'--custom-card-color':card.cardColor,'--custom-pattern-color':card.patternColor} as CSSProperties}>
      {chai && <img className="featured-chai-photo" src="/profile-art/chai.webp" alt=""/>}
      {image
        ? username && target
          ? <SocialAppLink destination={target} className="featured-video-preview" href={target} rel="noopener noreferrer" aria-label={`Watch ${card.title || 'featured video'}`}>{image}</SocialAppLink>
          : image
        : !chai && Icon && <span className="featured-tile-icon"><Icon size={19} aria-hidden="true"/></span>}
      <h3 style={{color:card.titleColor}}>{card.title || featureKinds[card.kind]}</h3>
      {card.kind === 'affiliate' && <small>Affiliate link · I may earn a commission.</small>}
      {card.description && <p className="preserve">{card.description}</p>}
      {card.kind === 'inquiry' && (site.contact && username
        ? <InquiryForm email={site.contact}/>
        : <small>{site.contact ? 'Visitors can send a message from your live page.' : 'Add a public business email in Contact.'}</small>)}
      {target && action && (username
        ? <SocialAppLink destination={target} className="featured-tile-action" href={target} rel={card.kind === 'affiliate' ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}>{button}</SocialAppLink>
        : <span className="featured-tile-action">{button}</span>)}
    </li>];
  });
  function renderProfileLink(block:Block) {
    const label = <>{block.icon && <LinkIcon icon={block.icon}/>}<span>{block.title}</span></>;
    return username
      ? <SocialAppLink destination={block.content} className="profile-link" href={`/${username}/${linkSlug(block)}`} key={block.id}>{label}</SocialAppLink>
      : <span className="profile-link" key={block.id}>{label}</span>;
  }

  return <article className="creator-card stack" lang={site.language ?? 'en'} data-theme={site.theme} data-grouped-links={grouped || undefined} data-profile-animation={profileAnimationStyle(site) || undefined} data-has-mascot={mascot ? true : undefined} data-layout={layout} data-header-layout={headerLayout} style={{'--profile-bg':site.colors?.background ?? background,'--profile-fg':site.colors?.foreground ?? foreground,'--profile-accent':site.colors?.accent ?? accent,'--profile-heading-font':profileFontStack(profileFonts[typography.headingFont].family,site.language),
    '--profile-name-size':typography.nameSize / 16 + 'rem',
    '--profile-subtitle-size':typography.subtitleSize / 16 + 'rem',
    '--profile-body-size':typography.bodySize / 16 + 'rem',
    '--profile-button-size':typography.buttonSize / 16 + 'rem',
    fontFamily:profileFontStack(profileFonts[typography.bodyFont].family,site.language)} as CSSProperties}>

    <header className="profile-cover" data-media={Boolean(headerMedia || headerGradient)} data-custom-color={Boolean(site.headerColor)} style={{backgroundColor:site.headerColor,backgroundImage:headerGradient}}>
      {headerMedia && (headerVideo
        ? <video className="profile-cover-media" src={headerMedia} autoPlay muted loop playsInline preload="metadata" aria-hidden="true"/>
        : <img className="profile-cover-media" src={headerMedia} alt=""/>)}
      {username && <div className="profile-cover-share"><ShareProfile name={site.name}/></div>}
      <div className="profile-cover-content stack">
    {avatar
      ? <img className="avatar profile-avatar" src={avatar} alt=""/>
      : <div className="avatar" aria-hidden="true">{site.name.slice(0,2).toUpperCase()}</div>}
    <div className="profile-heading">
      <h2>{site.name}</h2>
      {(site.headline ?? site.category) && <p className="profile-headline">{site.headline ?? site.category}</p>}
    </div>
    {site.bio && <p className="preserve">{site.bio}</p>}
        {linksInHeader && renderIcons(socialLinks)}
      </div>
    </header>
    {mascot && <ProfileMascot animal={mascot} key={mascot}/>}
    {!grouped && visible.filter(block=>block.kind==='link' && !isSocialLink(block)).map(renderProfileLink)}
    {!grouped && !linksInHeader && renderIcons(socialLinks,layout === 'social-buttons')}
    {!!featured.length && <FeaturedCards layout={site.featuredLayout ?? 'carousel'} count={featured.length}>{featured}</FeaturedCards>}
    {banner && <img className="profile-banner" src={banner} alt=""/>}
    {visible.filter(block=>block.kind !== 'link' || (grouped && !isSocialLink(block))).map(block=>{
      if (block.kind === 'link') return renderProfileLink(block);
      if (block.kind === 'heading') return <h3 className="profile-content-heading" key={block.id} style={{
        textAlign:block.headingAlign ?? 'center',
        fontSize:((block.headingSize ?? 20)/16)+'rem',
        color:block.headingColor,
      }}>{block.title}</h3>;
      if (block.kind === 'text') return <section key={block.id}><strong>{block.title}</strong><p className="preserve">{block.content}</p></section>;

      const label = block.kind === 'course' ? 'View course' : 'View offer';
      return <section className="profile-offer stack" key={block.id}>
        <h3>{block.title}</h3>
        {block.priceLabel && <strong>{block.priceLabel}</strong>}
        {block.content && <p className="preserve">{block.content}</p>}
        {username && block.destination
          ? <a className="profile-link" href={block.destination} rel="noopener noreferrer">{label}</a>
          : <span className="profile-link">{label}</span>}
      </section>;
    })}
    {grouped && socialLinks.length > 0 && <section className="profile-social-group stack">
      <h3 className="profile-content-heading">Socials</h3>
      {renderIcons(socialLinks,true)}
    </section>}
    {!!site.wishlist?.length && <section className="profile-wishlist stack">
      <h3>{site.wishlistTitle?.trim() || 'Affiliate links'}</h3>
      <ul>
        {site.wishlist.map(item=>{
          const retailer = wishlistRetailer(item.url);
          const image = urlSchema.safeParse(item.imageUrl);
          if (!retailer || !item.title.trim()) return null;
          return <li key={item.id} className="wishlist-product">
            {image.success ? <img src={image.data} alt="" loading="lazy" referrerPolicy="no-referrer"/> : <ShoppingBag size={22} aria-hidden="true"/>}
            <div className="stack"><small>{retailer}</small><strong>{item.title}</strong>
              {item.note && <p className="preserve">{item.note}</p>}
              {username ? <a href={item.url} rel="sponsored noopener noreferrer">View on {retailer}</a> : <span>View on {retailer}</span>}
            </div>
          </li>;
        })}
      </ul>
    </section>}
    {store}
    {!!contacts.length && <section className="profile-contact">
      <h3>Work with me</h3>
      <div className="profile-contact-actions">
        {contacts.map(({label,href,icon}) => username
          ? <a className="profile-link" data-method={label.toLowerCase()} key={label} href={href}>{icon}{label}</a>
          : <span className="profile-link" data-method={label.toLowerCase()} key={label}>{icon}{label}</span>)}
      </div>
    </section>}
  </article>;
}
