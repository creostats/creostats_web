'use client';

import { useState } from 'react';
import { Share2 } from 'lucide-react';

export function ShareProfile({name,path,label}:{name:string;path?:string;label?:string}) {
  const [status,setStatus] = useState('');
  const [showLink,setShowLink] = useState(false);
  const [url,setUrl] = useState('');

  async function share() {
    const link = new URL(path ?? window.location.pathname,window.location.origin).href;
    setStatus('');
    setShowLink(false);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({title:name,url:link});
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setStatus(label ? 'Media kit link copied.' : 'Profile link copied.');
    } catch {
      setUrl(link);
      setShowLink(true);
    }
  }

  return <div className={label ? 'profile-share profile-share-text' : 'profile-share'}>
    <button type="button" className="button secondary" onClick={share} aria-label={label ?? 'Share profile'} title={label ?? 'Share profile'}>
      <Share2 size={18} aria-hidden="true"/>{label}
    </button>
    <span role="status">{status}</span>
    {showLink && <input aria-label={label ? 'Media kit link' : 'Profile link'} readOnly value={url} onFocus={event=>event.target.select()}/>}
  </div>;
}
