'use client';

import { useState } from 'react';

export function StoryCardActions({kind,slug}:{kind:'link'|'product';slug:string}) {
  const url = '/dashboard/story-card?' + new URLSearchParams({kind,slug});
  const [file,setFile] = useState<File | null>(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');

  async function share() {
    setMessage('');
    if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
      setMessage('Download the card to post it from your app.');
      return;
    }
    if (file) {
      try {
        await navigator.share({files:[file]});
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          setMessage('Download the card to post it from your app.');
        }
      }
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(url);
      if (!response.ok || response.headers.get('content-type') !== 'image/png') throw new Error('Card unavailable');
      const image = new File([await response.blob()],slug+'-story.png',{type:'image/png'});
      if (!navigator.canShare({files:[image]})) {
        setMessage('Download the card to post it from your app.');
        return;
      }
      setFile(image);
      setMessage('Card ready. Tap Open share menu.');
    } catch {
      setMessage('Could not load the story card. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="row">
    <a href={url} download>Download story card</a>
    <button type="button" className="button secondary" onClick={share} disabled={busy}>
      {busy ? 'Preparing…' : file ? 'Open share menu' : 'Share story card'}
    </button>
    {message && <span role="status">{message}</span>}
  </div>;
}
