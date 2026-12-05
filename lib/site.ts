import { z } from 'zod';

export const categories = ['Gaming','Education','Fitness','Fashion','Beauty','Technology','Travel','Food','Music','Art','Entertainment','Lifestyle'] as const;
export const themes = {
  studio: ['#ffffff','#16192a','#4cc9f0'],
  'violet-horizon': ['#100e21','#fcf8ff','#ad8aff'],
  lilac: ['#f2ecff','#21163b','#6944d1'],
  ink: ['#181822','#faf7ff','#a78bfa'],
  moss: ['#e3eddf','#203321','#326747'],
  coral: ['#ffebe4','#401f28','#a23457'],
  coast: ['#dff1ff','#102b41','#175f99'],
  honey: ['#fff2c6','#402c18','#8b501d'],
  paper: ['#f7f5ef','#292622','#49413b'],
  dusk: ['#261631','#fbe7ff','#e5a3fa'],
  mint: ['#d7f7ee','#123c34','#237558'],
  slate: ['#e5eaf2','#1e293b','#415a80'],
  'silver-trail': ['#dce7eb','#18252c','#315d72'],
  'apricot-glow': ['#ffe1d4','#3c292e','#943e59'],
  'sage-cloud': ['#dfece3','#203529','#365f49'],
} as const;
export const themeLayouts = {
  studio: 'header-icons',
  'violet-horizon': 'header-icons',
  lilac: 'header-icons',
  ink: 'social-buttons',
  moss: 'link-footer',
  coral: 'social-buttons',
  coast: 'link-footer',
  honey: 'social-buttons',
  paper: 'social-buttons',
  dusk: 'header-icons',
  mint: 'link-footer',
  slate: 'link-footer',
  'silver-trail': 'social-buttons',
  'apricot-glow': 'social-buttons',
  'sage-cloud': 'social-buttons',
} as const satisfies Record<keyof typeof themes, 'header-icons' | 'link-footer' | 'social-buttons'>;

export const profileFonts = {
  sans: {label:'Modern sans', family:'system-ui, sans-serif'},
  serif: {label:'Classic serif', family:'Georgia, serif'},
  condensed: {label:'Condensed sans', family:'"Arial Narrow", "Liberation Sans Narrow", sans-serif'},
  mono: {label:'Monospace', family:'ui-monospace, Consolas, monospace'},
  inter: {label:'Inter', family:'"Inter Variable", sans-serif'},
  manrope: {label:'Manrope', family:'"Manrope Variable", sans-serif'},
  'dm-sans': {label:'DM Sans', family:'"DM Sans Variable", sans-serif'},
  'playfair-display': {label:'Playfair Display', family:'"Playfair Display Variable", Georgia, serif'},
  'space-grotesk': {label:'Space Grotesk', family:'"Space Grotesk Variable", sans-serif'},
  'roboto-condensed': {label:'Roboto Condensed', family:'"Roboto Condensed Variable", sans-serif'},
  caveat: {label:'Caveat · handwritten', family:'Caveat, cursive'},
  'dancing-script': {label:'Dancing Script · handwritten', family:'"Dancing Script", cursive'},
  pacifico: {label:'Pacifico · brush script', family:'Pacifico, cursive'},
  'archivo-black': {label:'Archivo Black · display', family:'"Archivo Black", sans-serif'},
  'cormorant-garamond': {label:'Cormorant Garamond · editorial', family:'"Cormorant Garamond", serif'},
  'ibm-plex-mono': {label:'IBM Plex Mono', family:'"IBM Plex Mono", monospace'},
} as const;
export const proFontKeys = new Set<string>(['caveat','dancing-script','pacifico','archivo-black','cormorant-garamond']);
export const profileLanguages = {
  en:{name:'English',font:''},
  hi:{name:'हिन्दी · Hindi',font:'"Noto Sans Devanagari Variable"'},
  mr:{name:'मराठी · Marathi',font:'"Noto Sans Devanagari Variable"'},
  ta:{name:'தமிழ் · Tamil',font:'"Noto Sans Tamil Variable"'},
  te:{name:'తెలుగు · Telugu',font:'"Noto Sans Telugu Variable"'},
  bn:{name:'বাংলা · Bengali',font:'"Noto Sans Bengali Variable"'},
} as const;
export function profileFontStack(family:string, language:keyof typeof profileLanguages = 'en') {
  const regional = profileLanguages[language].font;
  return regional ? family.replace(/,\s*(sans-serif|serif|cursive|monospace)$/, `, ${regional}, $1`) : family;
}

export const headerPresets = {
  sunset:{name:'Indigo sunset',src:'/headers/indigo-sunset.webp'},
  botanical:{name:'Forest canopy',src:'/headers/forest-canopy.webp'},
  aurora:{name:'Aurora',gradient:'radial-gradient(ellipse at 25% 0%, #40e0b7, transparent 58%), radial-gradient(ellipse at 80% 80%, #7856db, transparent 60%), linear-gradient(#091932, #091932)'},
  ember:{name:'Desert ember',gradient:'radial-gradient(ellipse at 10% 90%, #a73652, transparent 62%), radial-gradient(ellipse at 90% 10%, #f4b174, transparent 64%), linear-gradient(#451e40, #451e40)'},
  tide:{name:'Midnight tide',gradient:'radial-gradient(ellipse at 18% 20%, #48b9cc, transparent 58%), radial-gradient(ellipse at 85% 95%, #255999, transparent 65%), linear-gradient(#07162c, #07162c)'},
  orchid:{name:'Velvet orchid',gradient:'radial-gradient(ellipse at 80% 15%, #d681c3, transparent 62%), radial-gradient(ellipse at 10% 80%, #6939ba, transparent 58%), linear-gradient(#271547, #271547)'},
  cobalt:{name:'Cobalt ribbons',gradient:'repeating-linear-gradient(138deg, #8edfff26 0 2px, transparent 2px 18px), linear-gradient(130deg, #101745, #245baf 58%, #152a65)'},
  jade:{name:'Jade glass',gradient:'linear-gradient(128deg, #94e6c033 28%, transparent 28% 62%, #d2ffcc30 62%), radial-gradient(ellipse at 80% 0%, #439e7a, #103d3b 65%, #112a32)'},
  rose:{name:'Rose quartz',gradient:'linear-gradient(155deg, transparent 39%, #f5d2b34d 40%, transparent 48%), radial-gradient(ellipse at 80% 22%, #efad99, #a44c79 52%, #451d54)'},
  constellation:{name:'Constellation',gradient:'radial-gradient(circle at 12% 25%, #e1deff 0 1px, transparent 2px), radial-gradient(circle at 36% 72%, #e1deff 0 1px, transparent 2px), radial-gradient(circle at 66% 16%, #e1deff 0 1px, transparent 2px), radial-gradient(circle at 88% 58%, #e1deff 0 1px, transparent 2px), radial-gradient(ellipse at 75% 95%, #574494, #141330 70%)'},
  bronze:{name:'Bronze silk',gradient:'repeating-linear-gradient(165deg, #ffe8aa15 0 1px, transparent 1px 6px), linear-gradient(120deg, #251b29, #a66f43 53%, #46283a)'},
  cloud:{name:'Violet mist',gradient:'radial-gradient(ellipse at 25% 75%, #a4a9f0, transparent 50%), radial-gradient(ellipse at 85% 20%, #b76baf, transparent 56%), linear-gradient(148deg, #473771, #21183c)'},
} as const;
export function profileHeaderLayout(site:Site) {
  return site.headerLayout ?? (['violet-horizon','coast','slate','dusk'].includes(site.theme) ? 'full' : 'card');
}

const fontKey = z.enum(Object.keys(profileFonts) as [keyof typeof profileFonts, ...Array<keyof typeof profileFonts>]);
const themeKey = z.enum(Object.keys(themes) as [keyof typeof themes, ...Array<keyof typeof themes>]);
const typographySchema = z.object({
  headingFont: fontKey.optional(),
  bodyFont: fontKey.optional(),
  nameSize: z.number().int().min(20).max(44).optional(),
  subtitleSize: z.number().int().min(12).max(24).optional(),
  bodySize: z.number().int().min(13).max(22).optional(),
  buttonSize: z.number().int().min(13).max(22).optional(),
});
export type ProfileTypography = z.infer<typeof typographySchema>;

type ThemeTypeface = Pick<Required<ProfileTypography>, 'headingFont' | 'bodyFont' | 'nameSize'>;
const themeTypefaces: Record<keyof typeof themes, ThemeTypeface> = {
  studio: {headingFont:'manrope',bodyFont:'inter',nameSize:30},
  'silver-trail': {headingFont:'manrope',bodyFont:'inter',nameSize:30},
  'apricot-glow': {headingFont:'manrope',bodyFont:'inter',nameSize:30},
  'sage-cloud': {headingFont:'manrope',bodyFont:'inter',nameSize:30},
  'violet-horizon': {headingFont:'space-grotesk',bodyFont:'dm-sans',nameSize:32},
  lilac: {headingFont:'manrope',bodyFont:'dm-sans',nameSize:30},
  ink: {headingFont:'space-grotesk',bodyFont:'inter',nameSize:32},
  moss: {headingFont:'playfair-display',bodyFont:'dm-sans',nameSize:28},
  coral: {headingFont:'dm-sans',bodyFont:'manrope',nameSize:32},
  coast: {headingFont:'manrope',bodyFont:'inter',nameSize:28},
  honey: {headingFont:'playfair-display',bodyFont:'dm-sans',nameSize:30},
  paper: {headingFont:'playfair-display',bodyFont:'inter',nameSize:34},
  dusk: {headingFont:'space-grotesk',bodyFont:'dm-sans',nameSize:32},
  mint: {headingFont:'manrope',bodyFont:'dm-sans',nameSize:28},
  slate: {headingFont:'roboto-condensed',bodyFont:'inter',nameSize:30},
};

export function resolveProfileTypography(site: Site): Required<ProfileTypography> {
  const defaults = themeTypefaces[site.theme];
  const legacy = site.font ? {headingFont:site.font,bodyFont:site.font} : {};
  return {
    ...defaults, subtitleSize:15, bodySize:16, buttonSize:15,
    ...(site.typography?.[site.theme] ?? legacy),
  };
}

export const profileColorKeys = ['background','foreground','accent'] as const;
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i).optional();

export const usernameSchema = z.string().regex(/^[a-z][a-z0-9-]{2,29}$/).refine(value => value !== 'example');
export const urlSchema = z.url().max(500).refine((value) => {
  const url = URL.parse(value);
  return url?.protocol === 'https:' && !url.username && !url.password;
}, 'Use an HTTPS URL without credentials.');
const retailerHosts: Record<string,string> = {
  'amazon.in':'Amazon India', 'amzn.to':'Amazon India',
  'flipkart.com':'Flipkart', 'fkrt.it':'Flipkart',
  'myntra.com':'Myntra', 'ajio.com':'Ajio', 'nykaa.com':'Nykaa',
};
export function wishlistRetailer(value:string) {
  const url = URL.parse(value.trim());
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/^(www|m)\./,'');
  return Object.hasOwn(retailerHosts,host) ? retailerHosts[host] : null;
}
const wishlistItem = z.object({
  id:z.uuid(),
  title:z.string().trim().min(1).max(100),
  url:urlSchema.refine(value=>Boolean(wishlistRetailer(value))),
  imageUrl:z.union([urlSchema,z.literal('')]).optional(),
  note:z.string().trim().max(240).optional(),
});
export type WishlistItem = z.infer<typeof wishlistItem>;

export const upiId = z.string().trim().max(120).regex(/^[a-z0-9][a-z0-9._-]*@[a-z0-9][a-z0-9-]*$/i);
export const upiPayee = z.string().trim().min(1).max(80);

export const defaultChaiAmount = 49;
export const maxChaiAmount = 100000;

export const featureKinds = {
  connect:'Connect with me', video:'Featured video', support:'Buy me a treat',
  shoutout:'Shoutout', promotion:'Promotion', thanks:'Thank-you note', link:'Featured link', custom:'Custom card', affiliate:'Affiliate link', inquiry:'Inquiry form', meeting:'Book a meeting',
} as const;
export const featureIcons = {
  auto:'Default icon', none:'No icon', star:'Star', link:'Link', gift:'Gift',
  mail:'Email', play:'Play', coffee:'Cup', sparkle:'Sparkle',
} as const;
export const featureTones = ['signature','berry','ocean','gold','forest'] as const;
export const meetingBookingUrl = urlSchema.refine(value=>{
    const url = new URL(value);
    return !url.port && (url.hostname === 'calendar.app.google'
      || (url.hostname === 'calendar.google.com' && url.pathname.startsWith('/calendar/appointments/')));
  }, 'Use a Google Calendar booking link.');
export const cardFinishPatterns = {
  dotted:'Classic dots', confetti:'Mixed dots', orbitDots:'Two-tone dots', bubbleDots:'Bubble dots',
} as const;

export const proCardFinishes = {
  gradient:'Gradient glow', glass:'Frosted glass', metallic:'Metallic sheen',
  grid:'Soft grid', waves:'Ripple waves', diagonal:'Diagonal lines',
  sunsetPhoto:'Ripple waves', canopyPhoto:'Soft grid', notebookPhoto:'Diagonal lines', teaPhoto:'Confetti',
  ...cardFinishPatterns,
} as const;

export function isProCardFinish(finish:FeaturedCard['surface']) {
  return finish !== undefined && Object.hasOwn(proCardFinishes,finish);
}

const featureSchema = z.object({
  id:z.uuid().optional(),
  kind:z.enum(['connect','video','support','shoutout','promotion','thanks','link','custom','affiliate','inquiry','meeting','none']),
  title:z.string().trim().max(100).optional(),
  description:z.string().trim().max(500).optional(),
  url:z.union([urlSchema,z.literal('')]).optional(),
  upiId:z.union([upiId,z.literal('')]).optional(),
  upiPayee:z.union([upiPayee,z.literal('')]).optional(),
  chaiAmount:z.number().int().min(1).max(maxChaiAmount).optional(),
  size:z.enum(['small','large']).optional(),
  tone:z.enum(featureTones).optional(),
  icon:z.enum(Object.keys(featureIcons) as [keyof typeof featureIcons, ...Array<keyof typeof featureIcons>]).optional(),
  buttonLabel:z.string().trim().max(40).optional(),
  align:z.enum(['left','center']).optional(),
  surface:z.enum(['soft','outline','plain','gradient','glass','dotted','metallic','sunsetPhoto','canopyPhoto','notebookPhoto','teaPhoto','grid','waves','diagonal','confetti','orbitDots','bubbleDots']).optional(),
  titleColor:hexColor,
  cardColor:hexColor,
  patternColor:hexColor,
}).refine(card=>{
  if (card.kind === 'meeting') return meetingBookingUrl.safeParse(card.url).success;
  if (card.kind === 'support') return Boolean(card.upiId && card.upiPayee);
  if (card.kind === 'video' || card.kind === 'link' || card.kind === 'affiliate') return Boolean(card.url);
  if (card.kind === 'thanks' || card.kind === 'custom') return Boolean(card.title || card.description || card.url);
  return true;
});

export type FeaturedCard = z.infer<typeof featureSchema>;

export function creatorFeaturedCards(site: Site): FeaturedCard[] {
  const cards = site.featuredCards ?? (site.featured ? [site.featured] : []);
  return [
    ...cards.filter(card => card.kind !== 'connect' && card.kind !== 'none'),
    ...(site.inquiryForm ? [{kind:'inquiry' as const}] : []),
    ...(site.meetingUrl ? [{kind:'meeting' as const,url:site.meetingUrl}] : []),
  ];
}
export const linkIcons = {
  website: 'Custom website',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  shorts: 'YouTube Shorts',
  playStore: 'Google Play',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  snapchat: 'Snapchat',
  threads: 'Threads',
  twitch: 'Twitch',
  pinterest: 'Pinterest',
  reddit: 'Reddit',
  discord: 'Discord',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  x: 'X',
  github: 'GitHub',
  dribbble: 'Dribbble Shots',
  email: 'Email / newsletter',
  shop: 'Shop',
} as const;

const blockSchema = z.object({
  headingAlign:z.enum(['left','center','right']).optional(),
  headingSize:z.number().int().min(14).max(40).optional(),
  headingColor:hexColor,
  id: z.uuid(),
  kind: z.enum(['link','heading','text','course','offer']),
  title: z.string().trim().min(1).max(140),
  content: z.string().max(1400),
  destination: urlSchema.optional(),
  priceLabel: z.string().trim().max(40).optional(),
  icon: z.enum(Object.keys(linkIcons) as [keyof typeof linkIcons, ...Array<keyof typeof linkIcons>]).optional(),
  audienceCount: z.number().int().min(0).max(10_000_000_000).optional(),
  slug: z.union([z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/).refine(value=>value !== 'media-kit'), z.literal('')]).optional(),
  hidden: z.boolean(),
}).refine(block => {
  if (block.kind === 'link') return urlSchema.safeParse(block.content).success;
  if (block.kind === 'course' || block.kind === 'offer') return Boolean(block.destination);
  return true;
});
export const audienceBreakdowns = {
  cities:'Top cities', ages:'Age groups', gender:'Gender',
} as const;
export const mediaPlatforms = {instagram:'Instagram',youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook'} as const;
const audienceSchema = z.object({
  cities:z.string().max(400).optional(),
  ages:z.string().max(400).optional(),
  gender:z.string().max(400).optional(),
});
export type AudienceDetails = z.infer<typeof audienceSchema>;

const mediaKitDetails = z.object({
  location:z.string().trim().max(100).optional(),
  engagement:z.object({
    instagram:z.number().min(0).max(100).optional(),
    youtube:z.number().min(0).max(100).optional(),
    tiktok:z.number().min(0).max(100).optional(),
    facebook:z.number().min(0).max(100).optional(),
  }).optional(),
  audience:audienceSchema.optional(),
  platformAudience:z.object({
    instagram:audienceSchema.optional(),
    youtube:audienceSchema.optional(),
    tiktok:audienceSchema.optional(),
    facebook:audienceSchema.optional(),
  }).optional(),
  packages:z.array(z.object({
    id:z.uuid(),
    title:z.string().trim().min(1).max(80),
    rate:z.string().trim().max(45),
    description:z.string().trim().max(240),
  })).max(8).optional(),
});
export type MediaKitDetails = z.infer<typeof mediaKitDetails>;

export function audienceRows(value:string | undefined) {
  return (value ?? '').split(/\r?\n/).flatMap(line=>{
    const match = /^(.*?)\s*\|\s*(\d{1,3}(?:\.\d{1,2})?)\s*%?$/.exec(line.trim());
    if (!match?.[1] || Number(match[2]) > 100) return [];
    return [{label:match[1].trim(),percentage:Number(match[2])}];
  }).slice(0,8);
}

export const whatsappNumber = z.string().trim().regex(/^[1-9][0-9]{7,14}$/);

export const profileMascotsEnabled = false;

export const profileAnimations = {
  rise:'Gentle Rise',
  'icon-jiggle':'Icon Jiggle',
  pop:'Card Pop',
  fade:'Soft Fade',
} as const;

const profileAnimationSchema = z.enum(['rise','icon-jiggle','pop','fade']);
export type ProfileAnimation = z.infer<typeof profileAnimationSchema>;

export function profileAnimationStyle(site:Site):ProfileAnimation | '' {
  return site.animateProfile ? site.profileAnimation ?? 'rise' : '';
}

export const siteSchema = z.object({
  name: z.string().trim().min(1).max(80),
  language: z.enum(['en','hi','mr','ta','te','bn']).optional(),
  headline: z.string().trim().max(80).optional(),
  bio: z.string().max(500),
  category: z.enum(categories),
  theme: themeKey,
  font: fontKey.optional(),
  typography: z.partialRecord(themeKey, typographySchema).optional(),
  colors: z.object({background:hexColor,foreground:hexColor,accent:hexColor}).optional(),
  iconPath: z.string().regex(/^[0-9a-f-]{36}\/icon\/[0-9a-f-]{36}\.(png|jpg|webp)$/).optional(),
  bannerPath: z.string().regex(/^[0-9a-f-]{36}\/banner\/[0-9a-f-]{36}\.(png|jpg|webp)$/).optional(),
  animateProfile: z.boolean().optional(),
  profileAnimation: profileAnimationSchema.optional(),
  mascot: z.enum(['cat','rabbit','fox']).optional(),
  headerLayout: z.enum(['card','full']).optional(),
  headerPreset: z.enum(Object.keys(headerPresets) as [keyof typeof headerPresets, ...Array<keyof typeof headerPresets>]).optional(),
  headerColor: hexColor,
  headerPath: z.string().regex(/^[0-9a-f-]{36}\/header\/[0-9a-f-]{36}\.(png|jpg|webp|mp4|webm)$/).optional(),
  discoverable: z.boolean(),
  showMediaKit: z.boolean().optional(),
  showStore: z.boolean().optional(),

  blocks: z.array(blockSchema).max(120),
  contact: z.union([z.email().max(160), z.literal('')]),
  inquiryForm: z.boolean().optional(),
  meetingUrl: meetingBookingUrl.optional(),
  contactWhatsApp: z.union([whatsappNumber, z.literal('')]).optional(),
  kit: z.string().max(2000),
  mediaKitDetails: mediaKitDetails.optional(),
  syncYouTube: z.boolean().optional(),
  featured: featureSchema.optional(),
  featuredCards: z.array(featureSchema).max(14).optional(),
  wishlistTitle: z.string().trim().max(80).optional(),
  wishlist: z.array(wishlistItem).max(20).optional(),
  featuredLayout: z.enum(['carousel','stack']).optional(),
}).refine(site=>{
  const links = site.blocks.filter(block=>block.kind==='link').map(linkSlug);
  return new Set(links).size === links.length && new Set(site.blocks.map(block=>block.id)).size === site.blocks.length;
}, 'Use a unique short link for each block.');
export type Site = z.infer<typeof siteSchema>;
export type Block = Site['blocks'][number];
export function parseSite(value: unknown) {
  const parsed = siteSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
export function linkSlug(block: Pick<z.infer<typeof blockSchema>, 'id' | 'slug'>) { return block.slug || block.id; }

export function hasMediaKit(site: Site) {
  const details = site.mediaKitDetails;
  return Boolean(site.kit || site.contact || site.syncYouTube || details?.location || details?.packages?.length
    || Object.values(details?.engagement ?? {}).some(value=>typeof value==='number')
    || [details?.audience,...Object.values(details?.platformAudience ?? {})]
      .some(group=>Object.values(group ?? {}).some(input=>audienceRows(input).length)));
}
