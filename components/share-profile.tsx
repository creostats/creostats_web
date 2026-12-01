'use client';

import { useState } from 'react';
import { Copy, Share2 } from 'lucide-react';

export function ShareProfile({name,path,label,showCopy=false}:{name:string;path?:string;label?:string;showCopy?:boolean}) {
  const [status,setStatus] = useState('');
  const [showLink,setShowLink] = useState(false);
  const [url,setUrl] = useState('');

  const linkLabel = showCopy ? 'Website link' : label ? 'Media kit link' : 'Profile link';

  async function share(copyOnly = false) {
    const link = new URL(path ?? window.location.pathname,window.location.origin).href;
    setStatus('');
    setShowLink(false);
    if (!copyOnly && typeof navigator.share === 'function') {
      try {
        await navigator.share({title:name,url:link});
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setStatus(linkLabel+' copied.');
    } catch {
      setUrl(link);
      setShowLink(true);
    }
  }

  return <div className={label ? 'profile-share profile-share-text' : 'profile-share'}>
    <button type="button" className="button secondary" onClick={()=>share()} aria-label={label ?? 'Share profile'} title={label ?? 'Share profile'}>
      <Share2 size={18} aria-hidden="true"/>{label}
    </button>
    {showCopy && <button type="button" className="button secondary" onClick={()=>share(true)}>
      <Copy size={18} aria-hidden="true"/>Copy link
    </button>}
    <span role="status">{status}</span>
    {showLink && <input aria-label={linkLabel} readOnly value={url} onFocus={event=>event.target.select()}/>}
  </div>;
}
