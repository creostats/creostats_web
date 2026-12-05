'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Link from 'next/link';
import { Check, ChevronDown, GripVertical, UserRound, LayoutList, Palette, Mail, ContactRound, Store, Star, ShoppingBag, LockKeyhole } from 'lucide-react';
import { LinkIcon, SiteCard } from '@/components/site-card';
import { MediaKitDocument } from '@/components/media-kit-document';
import { defaultChaiAmount, maxChaiAmount } from '@/lib/site';
import { ShareProfile } from '@/components/share-profile';
import { categories, creatorFeaturedCards, featureKinds, cardFinishPatterns, featureIcons, featureTones, isProCardFinish, proCardFinishes, linkIcons, type FeaturedCard, wishlistRetailer, type WishlistItem, headerPresets, profileHeaderLayout, profileColorKeys, profileFonts, profileLanguages, profileMascotsEnabled, profileAnimations, profileAnimationStyle, type ProfileAnimation, proFontKeys, resolveProfileTypography, themeLayouts, type ProfileTypography, themes, type Site, type Block } from '@/lib/site';
import { lookupYouTubeSubscribers, resolveAffiliateImage, saveSite, setMediaKitShare, uploadCreatorImage } from './actions';
import { useRouter } from 'next/navigation';
import { MediaKitFields } from './media-kit-fields';
import { DashboardLanguageContext, DashboardText, type DashboardLanguage } from './dashboard-text';

function EditorBlock({block,expanded,onToggle,onChange,onDelete,onDuplicate,onCount}:{block:Block;expanded:boolean;onToggle:()=>void;onChange:(v:Block)=>void; onCount:(count:number, destination:string)=>void;onDelete:()=>void;onDuplicate:()=>void}) {
  const isCard = block.kind === 'course' || block.kind === 'offer';
  const sortable = useSortable({id:block.id});
  const [lookup, setLookup] = useState('');
  const [loadingCount, setLoadingCount] = useState(false);
  async function fetchCount() {
    setLookup('');
    setLoadingCount(true);
    try {
      const result = await lookupYouTubeSubscribers(block.content);
      if (result.count !== undefined) {
        onCount(result.count, block.content);
        setLookup('Count filled in. Save or publish to keep it.');
      } else {
        setLookup(result.error);
      }
    } catch {
      setLookup('Could not fetch the count. Try again later.');
    } finally {
      setLoadingCount(false);
    }
  }
  return <div className="block stack" ref={sortable.setNodeRef} style={{transform:CSS.Transform.toString(sortable.transform),transition:sortable.transition}}>
    <div className="link-block-header"><button type="button" className="grip" aria-label={`Move ${block.title}`} {...sortable.attributes} {...sortable.listeners}><GripVertical size={18}/></button>
          <button type="button" className="link-block-toggle" aria-expanded={expanded} aria-controls={'block-fields-'+block.id} onClick={onToggle}>
        <span><strong>{block.title || 'Untitled'}</strong><small>{block.kind}{block.hidden ? ' · Hidden' : ''}</small></span>
        <ChevronDown size={18} aria-hidden="true"/>
      </button>
    </div>
    <div className="stack link-block-fields" id={'block-fields-'+block.id} hidden={!expanded}>
      <label className="check"><input type="checkbox" checked={block.hidden} onChange={e=>onChange({...block,hidden:e.target.checked})}/>Hide</label>
    <label>Title<input maxLength={140} value={block.title} onChange={e=>onChange({...block,title:e.target.value})}/></label>
    {block.kind === 'heading' && <div className="stack">
      <label>Alignment<select value={block.headingAlign ?? 'center'} onChange={event=>onChange({...block,headingAlign:event.target.value as Block['headingAlign']})}>
        <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
      </select></label>
      <label>Heading size ({block.headingSize ?? 20} px)<input type="range" min={14} max={40} value={block.headingSize ?? 20}
        onChange={event=>onChange({...block,headingSize:event.target.valueAsNumber})}/></label>
      <div className="row profile-colors">
        <label>Custom heading color<input type="color" value={block.headingColor ?? '#202233'} onChange={event=>onChange({...block,headingColor:event.target.value})}/></label>
        {block.headingColor && <button type="button" onClick={()=>onChange({...block,headingColor:undefined})}>Use theme color</button>}
      </div>
    </div>}
    {block.kind === 'link' && <label>Destination URL<input type="url" maxLength={500} value={block.content} placeholder="https://" onChange={e=>onChange({...block,content:e.target.value})}/></label>}
    {block.kind === 'link' && <label>Link icon
      <select value={block.icon || ''} onChange={e=>onChange({...block,icon:(e.target.value || undefined) as Block['icon']})}>
        <option value="">No icon</option>
        {Object.entries(linkIcons).map(([value,name])=><option key={value} value={value}>{name}</option>)}
      </select>
    </label>}
    {block.kind === 'link' && block.icon && !['website','email','shop','playStore'].includes(block.icon) &&
      <label>{block.icon === 'youtube' || block.icon === 'shorts' ? 'Subscriber count' : 'Follower count'} (optional)
        <input type="number" min={0} max={10000000000} step={1} value={block.audienceCount ?? ''} onChange={e=>onChange({...block,audienceCount:e.target.value === '' ? undefined : e.target.valueAsNumber})}/>
      </label>}
    {block.kind === 'link' && (block.icon === 'youtube' || block.icon === 'shorts') &&
      <div className="stack">
        <button className="button secondary" type="button" onClick={fetchCount} disabled={loadingCount || !block.content.trim()}>
          {loadingCount ? 'Fetching…' : 'Fetch subscriber count'}
        </button>
        {lookup && <p role="status">{lookup}</p>}
      </div>}
    {block.kind === 'link' && <label>Short link name (optional)<input maxLength={40} placeholder="portfolio" value={block.slug || ''} onChange={e=>onChange({...block,slug:e.target.value})}/></label>}
    {isCard && <div className="stack">
      <label>Link to course or checkout<input type="url" maxLength={500} value={block.destination ?? ''} placeholder="https://" onChange={event=>onChange({...block,destination:event.target.value || undefined})}/></label>
      <label>Price or label (optional)<input maxLength={40} placeholder="Free or ₹499" value={block.priceLabel ?? ''} onChange={event=>onChange({...block,priceLabel:event.target.value})}/></label>
    </div>}
    {(block.kind === 'text' || isCard) && <label>{isCard ? 'Description' : 'Text'}<textarea maxLength={1400} value={block.content} onChange={e=>onChange({...block,content:e.target.value})}/></label>}
    <div className="row"><button type="button" onClick={onDuplicate}>Duplicate</button><button type="button" onClick={onDelete}>Delete</button></div>
    </div>
  </div>;
}
export function Editor({initial,hasPro,analytics,mediaKitPath,mediaKitToken,initialSection='Profile'}:{initial:Site;initialSection?:'Profile'|'Contact';hasPro:boolean;analytics:ReactNode;mediaKitPath?:string;mediaKitToken?:string}) {
  const [site,setSite] = useState(()=>({...initial,featuredCards:creatorFeaturedCards(initial),inquiryForm:undefined as Site['inquiryForm'],meetingUrl:undefined as Site['meetingUrl']}));
  const [animationReplay,setAnimationReplay] = useState(0);
  const [openBlockId,setOpenBlockId] = useState<string | null>(null);
  const [openFeaturedId,setOpenFeaturedId] = useState<string | null>(null);
  const [proPreview,setProPreview] = useState<{
    animation?:ProfileAnimation | ''; mascot?:Site['mascot'] | ''; fonts?:ProfileTypography; banner?:boolean; header?:Site['headerPreset']; theme?:Site['theme'];
  }>({});
  const [finishPreview,setFinishPreview] = useState<{cardId:string;surface:FeaturedCard['surface']} | null>(null);
  const trial = hasPro ? {} : proPreview;
  const previewTheme = trial.theme ?? site.theme;
  const typography = {...resolveProfileTypography({...site,theme:previewTheme}),...trial.fonts};
  const previewSite:Site = {
    ...site,
    theme:previewTheme,
    ...(!hasPro && finishPreview ? {
      featuredCards:creatorFeaturedCards(site).map((card,index)=>
        (card.id ?? 'legacy-' + index) === finishPreview.cardId ? {...card,surface:finishPreview.surface} : card),
    } : {}),
    animateProfile:trial.animation === undefined ? site.animateProfile : Boolean(trial.animation),
    profileAnimation:trial.animation === undefined ? site.profileAnimation : trial.animation || undefined,
    mascot:trial.mascot === '' ? undefined : trial.mascot ?? site.mascot,
    typography:trial.fonts ? {...site.typography,[previewTheme]:typography} : site.typography,
    ...(trial.header ? {headerPath:undefined,headerLayout:'full' as const,headerPreset:trial.header} : {}),
  };

  function chooseFont(key:'headingFont'|'bodyFont',font:keyof typeof profileFonts) {
    const trialOnly = !hasPro && proFontKeys.has(font);
    setProPreview(current=>{
      const fonts = {...current.fonts};
      if (trialOnly) fonts[key] = font;
      else delete fonts[key];
      return {...current,fonts:Object.keys(fonts).length ? fonts : undefined};
    });
    if (!trialOnly) updateTypography({[key]:font});
  }
  const featured = creatorFeaturedCards(site);
  function updateTypography(patch: ProfileTypography) {
    setSite(current=>({
      ...current,
      typography:{
        ...current.typography,
        [current.theme]:{...resolveProfileTypography(current),...patch},
      },
    }));
  }
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [mobile,setMobile] = useState(true);
  const [compact,setCompact] = useState(false);
  useEffect(()=>{
    const viewport = window.matchMedia('(max-width:700px)');
    const update = ()=>setCompact(viewport.matches);
    update();
    viewport.addEventListener('change',update);
    return ()=>viewport.removeEventListener('change',update);
  },[]);
  const [section,setSection] = useState<string>(initialSection);
  const [language,setLanguage] = useState<DashboardLanguage>('en');
  useEffect(()=>{
    try {
      const saved = localStorage.getItem('linkcreova-dashboard-language');
      if (saved === 'hi' || saved === 'hinglish') setLanguage(saved);
    } catch { /* Keep English when storage is unavailable. */ }
  },[]);
  const translations:Record<string,{hi:string;hinglish:string}> = {
    Profile:{hi:'प्रोफ़ाइल',hinglish:'Meri profile'},
    Links:{hi:'लिंक',hinglish:'Mere links'},
    Featured:{hi:'चुने हुए कार्ड',hinglish:'Custom cards'},
    Wishlist:{hi:'पसंदीदा उत्पाद',hinglish:'Affiliate links'},
    Appearance:{hi:'डिज़ाइन',hinglish:'Page design'},
    Contact:{hi:'संपर्क',hinglish:'Contact'},
    'Media kit':{hi:'मीडिया किट',hinglish:'Media kit'},
  };
  const sectionLabel = (name:string) => ({
    Profile:'Edit profile', Featured:'Custom cards', Wishlist:'Affiliate links', Appearance:'Page design',
  }[name] ?? name);
  const sectionText = (name:string) => <DashboardText en={sectionLabel(name)} {...translations[name]}/>;
  const sections = [
    {name:'Profile', icon:UserRound},
    {name:'Links', icon:LayoutList},
    {name:'Featured', icon:Star},
    {name:'Contact', icon:Mail},
    {name:'Wishlist', icon:ShoppingBag},
    {name:'Appearance', icon:Palette},
    {name:'Media kit', icon:ContactRound},
  ];
  const saving = useRef(false);
  const [uploading,setUploading] = useState<'icon' | 'banner' | 'header' | null>(null);

  async function upload(kind:'icon' | 'banner' | 'header', file:File | undefined) {
    if (!file) return;
    const body = new FormData();
    body.set('kind',kind);
    body.set('file',file);
    setUploading(kind);
    setMessage('');
    try {
      const result = await uploadCreatorImage(body);
      const path = result.path;
      if (path) {
        setSite(current=>({...current,[kind === 'icon' ? 'iconPath' : kind === 'banner' ? 'bannerPath' : 'headerPath']:path}));
        setMessage('Image uploaded. Save or publish to keep it.');
      } else {
        setMessage(result.error || 'Image upload failed.');
      }
    } catch {
      setMessage(kind === 'header' ? 'Upload failed. Choose a file up to 3 MB.' : 'Image upload failed. Choose an image up to 900 KB.');
    } finally {
      setUploading(null);
    }
  }
  const router = useRouter();
  const sensors = useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));

  function move(event:DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    const from = site.blocks.findIndex(block=>block.id === event.active.id);
    const to = site.blocks.findIndex(block=>block.id === event.over?.id);
    if (from >= 0 && to >= 0) setSite({...site,blocks:arrayMove(site.blocks,from,to)});
  }
  async function save(publish:boolean) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage('');
    try {
      const result = await saveSite(site,publish);
      setMessage(result.error || (publish ? 'Website published.' : 'Draft saved.'));
      if (!result.error) router.refresh();
    } catch {
      setMessage('Could not reach the server. Try saving again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  function add(kind:Block['kind']) {
    const id = crypto.randomUUID();
    setSite(current=>({...current,blocks:[...current.blocks,{id,kind,title:'New '+kind,content:'',hidden:false}]}));
    setOpenBlockId(id);
  }
  const isMediaKit = section === 'Media kit';
  const previewContent = isMediaKit
    ? <div className="media-kit-page media-kit-editor-preview"><MediaKitDocument site={site} preview/></div>
    : <SiteCard key={animationReplay} site={previewSite} previewBanner={trial.banner ? headerPresets.botanical.src : undefined}/>;

  function renderBlocks(blocks:Block[]) {
    return (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={move}>
          <SortableContext items={blocks.map(block=>block.id)} strategy={verticalListSortingStrategy}>
            {blocks.map(block=><EditorBlock key={block.id} block={block} expanded={openBlockId===block.id} onToggle={()=>setOpenBlockId(current=>current===block.id ? null : block.id)} onChange={updated=>setSite({...site,blocks:site.blocks.map(item=>item.id===block.id?updated:item)})} onCount={(audienceCount, destination)=>setSite(current=>({...current,blocks:current.blocks.map(item=>item.id===block.id && item.content===destination && (item.icon=== 'youtube' || item.icon=== 'shorts') ? {...item,audienceCount} : item)}))} onDelete={()=>setSite({...site,blocks:site.blocks.filter(item=>item.id!==block.id)})} onDuplicate={()=>{
              const id = crypto.randomUUID();
              setSite(current=>({...current,blocks:[...current.blocks,{...block,id,slug:''}]}));
              setOpenBlockId(id);
            }}/>)}
          </SortableContext>
        </DndContext>
    );
  }
  const editing = section !== 'Dashboard';
  return <DashboardLanguageContext.Provider value={language}>
    <div className="row between workspace-main">
      <nav className="row" aria-label="Creator workspace">
        <Link className="button secondary" href="/dashboard/store"><Store size={18} aria-hidden="true"/><DashboardText en="My store" hi="क्रिएटर स्टोर" hinglish="Mera store"/></Link>
        <Link className="button secondary" href="/dashboard/sponsors"><ContactRound size={18} aria-hidden="true"/><DashboardText en="Find sponsors" hi="प्रायोजक ढूँढें" hinglish="Sponsors dhoondo"/></Link>
        <button type="button" className={editing ? "button" : "button secondary"} aria-pressed={editing} onClick={()=>setSection('Profile')}>
          <UserRound size={18} aria-hidden="true"/><DashboardText en="Edit profile" hi="प्रोफ़ाइल संपादित करें" hinglish="Profile edit karo"/>
        </button>
        <button type="button" className={editing ? "button secondary" : "button"} aria-pressed={!editing} onClick={()=>setSection('Dashboard')}>
          <DashboardText en="Analytics" hi="आँकड़े" hinglish="Analytics"/>
        </button>
      </nav>
      <label className="dashboard-language"><DashboardText en="Dashboard language" hi="डैशबोर्ड की भाषा" hinglish="Dashboard ki language"/>
        <select value={language} onChange={event=>{
          const next = event.target.value as DashboardLanguage;
          setLanguage(next);
          try { localStorage.setItem('linkcreova-dashboard-language',next); } catch { /* Temporary preference. */ }
        }}>
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
          <option value="hinglish">Hinglish</option>
        </select>
      </label>
    </div>
    <div className={editing ? 'studio-editor editor-grid' : 'workspace-overview'}>
    {!editing ? <section className="workspace-analytics stack">{analytics}</section> : <>
    <nav className="workspace-nav" aria-labelledby="edit-webpage-title">
      <h2 id="edit-webpage-title"><DashboardText en="Edit your page" hi="वेबपेज संपादित करें" hinglish="Webpage edit karo"/></h2>
      <label className="workspace-phone-nav">
        <DashboardText en="What do you want to edit?" hi="एडिटर का हिस्सा" hinglish="Editor section"/>
        <select value={section} onChange={event=>setSection(event.target.value)}>
          {sections.map(({name})=><option key={name} value={name}>{language === 'en' ? sectionLabel(name) : translations[name][language]}</option>)}
        </select>
      </label>
      {sections.map(({name,icon:Icon})=><button type="button" key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>
        <Icon size={18} aria-hidden="true"/>{sectionText(name)}
      </button>)}
    </nav>
    <div className="card stack workspace-controls">
      <fieldset disabled={busy || uploading !== null} className="stack">
        <legend>{sectionText(section)}</legend>
        {section === 'Profile' && <>
        <label><DashboardText en="Page language" hi="पेज की भाषा" hinglish="Page ki language"/><select value={site.language ?? 'en'}
          onChange={event=>setSite({...site,language:event.target.value as Site['language']})}>
          {Object.entries(profileLanguages).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}
        </select></label>
        <label><DashboardText en="Display name" hi="दिखने वाला नाम" hinglish="Page par naam"/><input value={site.name} maxLength={80} onChange={e=>setSite({...site,name:e.target.value})}/></label>
        <label>Short headline<input maxLength={80} placeholder="e.g. Exam prep for students" value={site.headline ?? site.category}
          onChange={event=>setSite({...site,headline:event.target.value})}/></label>
        <label>About you<textarea rows={3} maxLength={500} value={site.bio} onChange={e=>setSite({...site,bio:e.target.value})}/></label>
        <label>Category<select value={site.category} onChange={e=>setSite({...site,category:e.target.value as Site['category']})}>{categories.map(category=><option key={category}>{category}</option>)}</select></label>
        <label>Profile photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>{
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          void upload('icon',file);
        }}/></label>
        {site.iconPath && <div><button type="button" onClick={()=>setSite({...site,iconPath:undefined})}>Remove profile photo</button></div>}
        <label className="check"><input type="checkbox" checked={site.discoverable} onChange={e=>setSite({...site,discoverable:e.target.checked})}/>Help people find my published page in search</label>
        </>}
        {section === 'Wishlist' && <>
          <label>Section title<input value={site.wishlistTitle ?? ''} maxLength={80} placeholder="Affiliate links"
            onChange={event=>setSite({...site,wishlistTitle:event.target.value})}/></label>
          <p>Paste your existing affiliate URL from Amazon India, Flipkart, Myntra, Ajio, or Nykaa.</p>
          {(site.wishlist ?? []).map(item=>{
            const retailer = wishlistRetailer(item.url);
            const update = (patch:Partial<WishlistItem>)=>setSite(current=>({
              ...current,wishlist:(current.wishlist ?? []).map(row=>row.id===item.id ? {...row,...patch} : row),
            }));
            return <fieldset className="stack featured-controls" key={item.id}>
              <legend>{item.title || 'New recommendation'}</legend>
              <label>Affiliate URL<input type="url" maxLength={500} placeholder="https://" value={item.url} onChange={event=>update({url:event.target.value, imageUrl:undefined})} onBlur={async event=>{
                const url = event.currentTarget.value;
                if (!wishlistRetailer(url) || item.imageUrl) return;
                const imageUrl = await resolveAffiliateImage(url).catch(()=>null);
                if (!imageUrl) return;
                setSite(current=>({...current,wishlist:current.wishlist?.map(row=>
                  row.id === item.id && row.url === url && !row.imageUrl ? {...row,imageUrl} : row)}));
              }}/></label>
              {item.url && <p>{retailer || 'Use a supported retailer link.'}</p>}
              <label>Product name<input maxLength={100} value={item.title} onChange={event=>update({title:event.target.value})}/></label>
              <label>Image URL (optional)<input type="url" maxLength={500} value={item.imageUrl ?? ''} onChange={event=>update({imageUrl:event.target.value})}/></label>
              <label>Why you recommend it<textarea rows={2} maxLength={240} value={item.note ?? ''} onChange={event=>update({note:event.target.value})}/></label>
              <div><button type="button" onClick={()=>setSite(current=>({
                ...current,wishlist:(current.wishlist ?? []).filter(row=>row.id!==item.id),
              }))}>Remove recommendation</button></div>
            </fieldset>;
          })}
          {(site.wishlist?.length ?? 0)<20 && <div><button type="button" className="button secondary" onClick={()=>setSite(current=>({
            ...current,wishlist:[...(current.wishlist ?? []),{id:crypto.randomUUID(),title:'',url:''}],
          }))}>Add recommendation</button></div>}
        </>}
        {section === 'Featured' && <>
          <p>Add cards for things you want visitors to see, such as a video, a link, or a treat.</p>
          <label>Card layout
            <select value={site.featuredLayout ?? 'carousel'} onChange={event=>setSite({...site,featuredLayout:event.target.value as Site['featuredLayout']})}>
              <option value="carousel">Single row (swipe)</option>
              <option value="stack">Single column</option>
            </select>
          </label>
          {featured.map((card,index)=>{
            function update(patch:Partial<FeaturedCard>) {
              setSite(current=>({...current,featuredCards:creatorFeaturedCards(current).map((item,i)=>i===index ? {...item,...patch} : item)}));
            }
            const canLink = !['support','thanks','inquiry'].includes(card.kind);
            const cardId = card.id ?? 'legacy-' + index;
            const expanded = openFeaturedId === cardId;
            function moveCard(destination: number) {
              setSite(current=>({...current,featuredCards:arrayMove(creatorFeaturedCards(current),index,destination)}));
              setOpenFeaturedId(card.id ?? 'legacy-' + destination);
            }
            const kindLabel = card.kind === 'none' ? 'Custom card' : featureKinds[card.kind];
            return <div className="stack featured-controls" key={cardId}>
              <button type="button" className="link-block-toggle" aria-expanded={expanded} aria-controls={'featured-fields-' + cardId}
                onClick={()=>setOpenFeaturedId(expanded ? null : cardId)}>
                <span><strong>{card.title?.trim() || kindLabel}</strong>{card.title?.trim() && <small>{kindLabel}</small>}</span>
                <ChevronDown size={18} aria-hidden="true"/>
              </button>
              <div id={'featured-fields-' + cardId} hidden={!expanded}>
                {expanded && <div className="stack">
                  <label>Card type<select value={card.kind} onChange={event=>{
                    const kind = event.target.value as FeaturedCard['kind'];
                    setSite(current=>{
                      const replacement:FeaturedCard = kind === 'support'
                        ? {id:card.id,kind,upiPayee:current.name}
                        : {id:card.id,kind};
                      return {
                        ...current,
                        featuredCards:creatorFeaturedCards(current).map((item,i)=>i===index ? replacement : item),
                      };
                    });
                  }}>
                    {Object.entries(featureKinds).filter(([kind])=>kind!=='connect').map(([kind,label])=><option key={kind} value={kind}
                      disabled={!hasPro && (kind === 'inquiry' || kind === 'meeting')}>
                      {label}{(kind === 'inquiry' || kind === 'meeting') && ' · Pro'}
                    </option>)}
                  </select></label>
                  <div className="split">
                    <label>Card size<select value={card.size ?? 'large'} onChange={event=>update({size:event.target.value as FeaturedCard['size']})}>
                      <option value="small">Small</option><option value="large">Large</option>
                    </select></label>
                    <label>Card color<select value={card.tone ?? ''} onChange={event=>update({tone:(event.target.value || undefined) as FeaturedCard['tone']})}>
                      <option value="">Default color</option>
                      {featureTones.map(tone=><option key={tone} value={tone}>{tone}</option>)}
                    </select></label>
                  </div>
                  <div className="row profile-colors">
                    <label>Custom card color<input type="color" value={card.cardColor ?? '#ffffff'}
                      onChange={event=>update({cardColor:event.target.value})}/></label>
                    {card.cardColor && <button type="button" onClick={()=>update({cardColor:undefined})}>Reset color</button>}
                  </div>
                  <label>Card icon<select value={card.icon ?? 'auto'} onChange={event=>update({icon:event.target.value as FeaturedCard['icon']})}>
                    {Object.entries(featureIcons).map(([value,label])=><option key={value} value={value}>{label}</option>)}
                  </select></label>
                  <div className="split">
                    <label>Card alignment<select value={card.align ?? 'left'} onChange={event=>update({align:event.target.value as FeaturedCard['align']})}>
                      <option value="left">Left</option><option value="center">Center</option>
                    </select></label>
                    <label>Card finish<select value={(finishPreview?.cardId === cardId ? finishPreview.surface : card.surface) ?? 'soft'} onChange={event=>{
                      const surface = event.target.value as FeaturedCard['surface'];
                      if (!hasPro && isProCardFinish(surface)) {
                        setFinishPreview({cardId,surface});
                      } else {
                        setFinishPreview(null);
                        update({surface});
                      }
                    }}>
                      <option value="soft">Soft fill</option><option value="outline">Outline</option><option value="plain">Plain</option>
                      {Object.entries(proCardFinishes).filter(([value])=>value === card.surface || Object.hasOwn(cardFinishPatterns,value)).map(([value,label])=><option key={value} value={value}>
                        {label} · {hasPro ? 'Pro' : 'Pro preview'}
                      </option>)}
                    </select></label>
                  </div>
                  <fieldset className="stack">
                    <legend>Patterns <span className="pattern-pro-label">{hasPro ? 'Pro' : 'Pro preview'}</span></legend>
                    <div className="row profile-colors">
                      <label>Pattern color<input type="color" value={card.patternColor ?? '#7651a8'}
                        onChange={event=>update({patternColor:event.target.value})}/></label>
                      {card.patternColor && <button type="button" onClick={()=>update({patternColor:undefined})}>Reset pattern color</button>}
                    </div>
                    <div className="pattern-gallery">
                      {(Object.keys(cardFinishPatterns) as (keyof typeof cardFinishPatterns)[]).map(surface=><button type="button" className="pattern-choice" key={surface}
                        aria-pressed={(finishPreview?.cardId === cardId ? finishPreview.surface : card.surface) === surface}
                        onClick={()=>{
                          if (hasPro) update({surface});
                          else setFinishPreview({cardId,surface});
                        }}>
                        <span className="header-preset-swatch card-finish-swatch" data-surface={surface} aria-hidden="true" style={{'--custom-pattern-color':card.patternColor,'--custom-card-color':card.cardColor} as React.CSSProperties}/>
                        <span className="pattern-choice-label">{cardFinishPatterns[surface]}<Check size={14} aria-hidden="true"/></span>
                      </button>)}
                    </div>
                  </fieldset>
                  <div className="row profile-colors">
                    <label>Card title color<input type="color" value={card.titleColor ?? site.colors?.foreground ?? themes[site.theme][1]}
                      onChange={event=>update({titleColor:event.target.value})}/></label>
                    {card.titleColor && <button type="button" onClick={()=>update({titleColor:undefined})}>Use theme color</button>}
                  </div>
                  <label>{card.kind === 'support' ? 'Treat title' : 'Custom title'}<input maxLength={100} placeholder={card.kind === 'support' ? featureKinds.support : undefined} value={card.title ?? ''} onChange={event=>update({title:event.target.value})}/></label>
                  <label>Description<textarea maxLength={500} value={card.description ?? ''} onChange={event=>update({description:event.target.value})}/></label>
                  {canLink && <label>{card.kind === 'meeting' ? 'Google Calendar booking link' : card.kind === 'video' ? 'Video URL' : card.kind === 'affiliate' ? 'Affiliate URL' : card.kind === 'link' ? 'Destination URL' : 'Destination URL (optional)'}
                    <input type="url" placeholder={card.kind === 'meeting' ? 'https://calendar.app.google/…' : 'https://'} maxLength={500} value={card.url ?? ''} onChange={event=>update({url:event.target.value})}/>
                  </label>}
                  {card.kind === 'meeting' && <small>Set Google Meet as the location in your Google Calendar appointment schedule.</small>}
                  {card.kind === 'inquiry' && <small>Messages go to the public business email in Contact.</small>}
                  {card.kind !== 'thanks' && card.kind !== 'inquiry' && <label>Button text (optional)<input maxLength={40} value={card.buttonLabel ?? ''} onChange={event=>update({buttonLabel:event.target.value})}/></label>}
                  {card.kind === 'support' && <>
                    <label>UPI ID<input maxLength={120} placeholder="yourname@bank" value={card.upiId ?? ''} onChange={event=>update({upiId:event.target.value})}/></label>
                    <label>Treat amount (₹)
                      <input type="number" min={1} max={maxChaiAmount} step={1} placeholder={String(defaultChaiAmount)}
                        value={card.chaiAmount ?? ''} onChange={event=>update({
                          chaiAmount:event.target.value === '' ? undefined : event.target.valueAsNumber,
                        })}/>
                    </label>
                    <label>UPI payee name<input maxLength={80} value={card.upiPayee ?? ''} onChange={event=>update({upiPayee:event.target.value})}/></label>
                  </>}
                  <div className="row">
                    <button type="button" disabled={index===0} onClick={()=>moveCard(index-1)}>Move left</button>
                    <button type="button" disabled={index===featured.length-1} onClick={()=>moveCard(index+1)}>Move right</button>
                    <button type="button" onClick={()=>{
                      setSite(current=>({...current,featuredCards:creatorFeaturedCards(current).filter((_,i)=>i!==index)}));
                      setOpenFeaturedId(null);
                    }}>Remove card</button>
                  </div>
                </div>}
              </div>
            </div>;
          })}
          {featured.length < 12 && <div><button className="button secondary" type="button" onClick={()=>{
            const id = crypto.randomUUID();
            setSite(current=>({
              ...current,featuredCards:[...creatorFeaturedCards(current),{id,kind:'custom'}],
            }));
            setOpenFeaturedId(id);
          }}>Add feature card</button></div>}
          <h3>Page content</h3>
        {hasPro ? <label>Banner below your links (Pro)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>{
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          void upload('banner',file);
        }}/></label> : <label className="check">
          <input type="checkbox" checked={Boolean(trial.banner)} onChange={event=>setProPreview({...proPreview,banner:event.target.checked})}/>
          Preview banner below your links · Pro
        </label>}
        {site.bannerPath && <div><button type="button" onClick={()=>setSite({...site,bannerPath:undefined})}>Remove banner</button></div>}
          {renderBlocks(site.blocks.filter(block=>block.kind !== 'link'))}
        </>}
        {section === 'Links' && <>
          {renderBlocks(site.blocks.filter(block=>block.kind === 'link'))}
          <div><button type="button" className="button secondary" onClick={()=>add('link')}>Add link</button></div>
        </>}
        {section === 'Appearance' && <>
        {!hasPro && <p>Try options labeled Pro in your preview. <Link href="/dashboard/pro">Get Pro</Link> to save and publish them.</p>}
        <label>Profile animation (Pro)
          <select value={profileAnimationStyle(previewSite)} onChange={event=>{
            const animation = event.target.value as ProfileAnimation | '';
            if (hasPro || (!animation && site.animateProfile)) {
              setSite({...site,animateProfile:Boolean(animation),profileAnimation:animation || undefined});
            }
            if (!hasPro) setProPreview({...proPreview,animation});
          }}>
            <option value="">None</option>
            {Object.entries(profileAnimations).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {profileAnimationStyle(previewSite) && <div>
          <button type="button" className="button secondary" onClick={()=>setAnimationReplay(value=>value+1)}>Replay animation</button>
        </div>}
        {profileMascotsEnabled && <label>Profile mascot (Pro)
          <select value={previewSite.mascot ?? ''}
            onChange={event=>{
              const mascot = event.target.value as NonNullable<Site['mascot']> | '';
              if (hasPro || (!mascot && site.mascot)) setSite({...site,mascot:mascot || undefined});
              setProPreview({...proPreview,mascot});
            }}>
            <option value="">None</option>
            <option value="cat">Cat</option>
            <option value="rabbit">Rabbit</option>
            <option value="fox">Fox</option>
          </select>
        </label>}
        <label>Theme<select value={previewTheme} onChange={event=>{
          const theme = event.target.value as Site['theme'];
          setProPreview(current=>({...current,theme:!hasPro && theme !== 'studio' ? theme : undefined}));
          if (hasPro || theme === 'studio') setSite(current=>({...current,theme}));
        }}>
          {(Object.keys(themes) as Site['theme'][]).map(theme=><option value={theme} key={theme}>
            {theme === 'violet-horizon' ? 'Violet Horizon' : theme} · {themeLayouts[theme] === 'social-buttons' ? 'Full buttons' : themeLayouts[theme] === 'link-footer' ? 'Icons below links' : 'Header icons'}
            {theme !== 'studio' && (hasPro ? ' · Pro' : ' · Pro preview')}
          </option>)}
        </select></label>
        <div className="stack">
          <h3>Typography</h3>
          {(['headingFont','bodyFont'] as const).map((key,index)=><label key={key}>
            {index === 0 ? 'Heading font' : 'Body font'}
            <select value={typography[key]} onChange={event=>chooseFont(key,event.target.value as keyof typeof profileFonts)}>
              {Object.entries(profileFonts).map(([fontKey,font])=><option key={fontKey} value={fontKey}>{font.label}{proFontKeys.has(fontKey) ? ' · Pro' : ''}</option>)}
            </select>
          </label>)}
          <div className="split">
            {([
              ['nameSize','Name',20,44], ['subtitleSize','Subtitle',12,24],
              ['bodySize','Body text',13,22], ['buttonSize','Buttons',13,22],
            ] as const).map(([key,label,min,max])=><label key={key}>
              {label} size ({typography[key]} px)
              <input type="range" min={min} max={max} value={typography[key]} onChange={event=>updateTypography({[key]:event.target.valueAsNumber})}/>
            </label>)}
          </div>
          <div><button type="button" className="button secondary" onClick={()=>{
            setProPreview(current=>({...current,fonts:undefined}));
            setSite(current=>({...current,typography:{...current.typography,[current.theme]:{}}}));
          }}>Reset typography for this theme</button></div>
        </div>
        <div className="row profile-colors">
          {profileColorKeys.map((key,index)=><label key={key}>
            {['Background','Text','Accent'][index]}
            <input type="color" value={site.colors?.[key] ?? themes[site.theme][index]}
              onChange={event=>setSite({...site,colors:{...site.colors,[key]:event.target.value}})}/>
          </label>)}
          {site.colors && <button type="button" className="button secondary" onClick={()=>setSite({...site,colors:undefined})}>Reset colors</button>}
        </div>
        <div className="stack">
          <h3>Header background</h3>
          <label>Header layout<select value={profileHeaderLayout(site)} onChange={event=>setSite({...site,headerLayout:event.target.value as Site['headerLayout']})}>
            <option value="card">Inset card</option><option value="full">Full width</option>
          </select></label>
          <fieldset className="stack">
            <legend>Generated backgrounds</legend>
            <div className="header-preset-grid">
              {Object.entries(headerPresets).map(([key,preset])=><button type="button" className="button secondary" key={key}
                aria-pressed={!previewSite.headerPath && previewSite.headerPreset===key} onClick={()=>{
                  const selected = key as Site['headerPreset'];
                  if (!hasPro) {
                    setProPreview(current=>({...current,header:selected}));
                  } else {
                    setProPreview(current=>({...current,header:undefined}));
                    setSite({...site,headerPreset:selected,headerLayout:'full',headerPath:undefined});
                  }
                }}>
                {'src' in preset ? <img src={preset.src} alt="" width={128} height={56}/>
                  : <span className="header-preset-swatch" aria-hidden="true" style={{backgroundImage:preset.gradient}}/>}
                <span className="header-preset-label">{preset.name}
                  <span className="header-preset-pro">
                    {!hasPro && <LockKeyhole size={12} aria-hidden="true"/>}
                    <span>{hasPro ? 'Pro' : 'Pro preview'}</span>
                  </span>
                </span>
              </button>)}
            </div>
            {trial.header ? <div><button type="button" onClick={()=>setProPreview(current=>({...current,header:undefined}))}>Clear Pro preview</button></div>
              : site.headerPreset && <div><button type="button" onClick={()=>setSite({...site,headerPreset:undefined})}>Remove preset</button></div>}
          </fieldset>
          <div className="row profile-colors">
            <label>Header color<input type="color" value={site.headerColor ?? site.colors?.background ?? themes[site.theme][0]}
              onChange={event=>setSite({...site,headerColor:event.target.value})}/></label>
            {site.headerColor && <button type="button" className="button secondary" onClick={()=>setSite({...site,headerColor:undefined})}>Reset header color</button>}
          </div>
          <fieldset className="stack">
          <legend>Custom header · Pro</legend>
          <small id="header-upload-size">Recommended size is 1600 × 900 px (16:9). Keep important details centred for mobile cropping. Maximum file size is 3 MB.</small>
          {hasPro ? <label>Upload an image or video<input aria-describedby="header-upload-size" type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" onChange={event=>{
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            void upload('header',file);
          }}/></label> : <label className="check">
            <input type="checkbox" checked={trial.header === 'botanical'} onChange={event=>setProPreview({...proPreview,header:event.target.checked ? 'botanical' : undefined})}/>
            Preview custom header media · Pro
          </label>}
          {site.headerPath && <div><button type="button" onClick={()=>setSite({...site,headerPath:undefined})}>Remove header media</button></div>}
          </fieldset>
        </div>
        </>}
        {section === 'Contact' && <>
          <h2>Work with me</h2>
          <p>Add either contact method to show this section below your content. These details will be public when you publish.</p>
          <label>Public business email<input type="email" maxLength={160} value={site.contact} onChange={event=>setSite({...site,contact:event.target.value})}/></label>
          <label><span className="row"><LinkIcon icon="whatsapp"/>WhatsApp number</span><input type="tel" inputMode="tel" maxLength={15} pattern="[1-9][0-9]{7,14}" placeholder="919876543210" value={site.contactWhatsApp ?? ''} onChange={event=>setSite({...site,contactWhatsApp:event.target.value.replace(/[^0-9]/g,'')})}/></label>
          <small>Include the country code, for example 91 for India.</small>
        </>}
        {section === 'Media kit' && <>
          <div className="row">
            <button type="button" className="button secondary" onClick={()=>window.print()}>Print / save as PDF</button>
            {mediaKitPath && mediaKitToken && <ShareProfile name={site.name+' media kit'} path={mediaKitPath+'?share='+mediaKitToken} label="Share private link"/>}
            {mediaKitPath && <Link href={mediaKitPath}>Open private kit</Link>}
          </div>
          <p>Your media kit is private. Anyone you send the private link to can open the latest saved version. Turning sharing off invalidates that link.</p>
          {(mediaKitPath || mediaKitToken) && <div><button type="button" className="button secondary" onClick={async()=>{
            setBusy(true);
            setMessage('');
            try {
              const result = await setMediaKitShare(!mediaKitToken);
              if (result.error) setMessage(result.error);
              else router.refresh();
            } catch {
              setMessage('Sharing could not be updated.');
            } finally {
              setBusy(false);
            }
          }}>{mediaKitToken ? 'Turn off link sharing' : 'Enable private link'}</button></div>}
          {!mediaKitPath && <p>Save your media kit details to open it or enable sharing.</p>}
          <label className="check"><input type="checkbox" checked={site.syncYouTube ?? false}
            onChange={event=>setSite({...site,syncYouTube:event.target.checked})}/>Show automatically refreshed YouTube stats</label>
          <p>Uses a public YouTube channel link added under Links. Save your changes to show the metrics on your media kit.</p>
          <h2>Media kit</h2>
          <p>Add your portfolio and sponsorship rates. Your media kit uses the public email from Contact.</p>
        <MediaKitFields data={site.mediaKitDetails ?? {}} onChange={mediaKitDetails=>setSite({...site,mediaKitDetails})}/>
        <label>Portfolio or additional notes<textarea rows={5} maxLength={2000} value={site.kit} onChange={e=>setSite({...site,kit:e.target.value})}/></label>
        </>}

      </fieldset>

    </div>
    <aside className="stack editor-preview">
      <div className="row between"><strong><DashboardText en="Page preview" hi="ड्राफ़्ट का पूर्वावलोकन" hinglish="Draft preview"/></strong><div className="row" role="group" aria-label="Preview size">
        <button type="button" className="button secondary" aria-pressed={mobile} onClick={()=>setMobile(true)}>Mobile</button>
        <button type="button" className="button secondary" aria-pressed={!mobile} onClick={()=>setMobile(false)}>Desktop</button>
      </div></div>
      {!isMediaKit && (trial.animation || trial.mascot || trial.fonts || trial.banner || trial.header) &&
        <p role="status">Pro preview · These effects only appear in your editor until you upgrade.</p>}
      {mobile || compact ? <div className="preview-shell"><div className="mobile-preview">
        <div className="phone-camera" aria-hidden="true"/>
        <div className="phone-screen" tabIndex={0} role="region" aria-label="Scrollable mobile preview"
          style={{background:isMediaKit ? '#fff' : site.colors?.background ?? themes[site.theme][0]}}>
          {previewContent}
        </div>
        <div className="phone-home" aria-hidden="true"/>
      </div>{!isMediaKit && !site.bio.trim() && !site.blocks.some(block=>!block.hidden) && <p className="preview-empty">Add a bio or a link to fill out your page.</p>}</div> : previewContent}
    </aside>
    <div className="workspace-save-bar">
        <div className="row workspace-save-buttons"><button type="button" disabled={busy || uploading !== null} className="button secondary" onClick={()=>save(false)}><DashboardText en="Save draft" hi="ड्राफ़्ट सहेजें" hinglish="Draft save karo"/></button><button type="button" disabled={busy || uploading !== null} className="button" onClick={()=>save(true)}><DashboardText en="Publish website" hi="वेबसाइट प्रकाशित करें" hinglish="Website publish karo"/></button></div>
      <p role="status">{busy ? 'Saving…' : uploading ? 'Uploading image…' : message}</p>
    </div>
    </>}
  </div>
  {isMediaKit && <div className="media-kit-page workspace-media-kit-print"><MediaKitDocument site={site} preview/></div>}
  </DashboardLanguageContext.Provider>;
}
