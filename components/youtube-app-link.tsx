'use client';

import type { ComponentProps } from 'react';

export function YouTubeAppLink({destination, href, ...props}:ComponentProps<'a'> & {destination:string;href:string}) {
  return <a {...props} href={href} onClick={event=>{
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const agent = navigator.userAgent;
    if (!/Instagram/i.test(agent) || !/Android|iPhone|iPad|iPod/i.test(agent)) return;
    let url:URL;
    try { url = new URL(destination); } catch { return; }
    if (url.protocol !== 'https:' || !['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(url.hostname)) return;

    event.preventDefault();
    if (href.startsWith('/')) void fetch(href,{redirect:'manual',keepalive:true}).catch(()=>{});
    if (/Android/i.test(agent)) {
      window.location.href = 'intent://'+url.host+url.pathname+url.search
        +'#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url='
        +encodeURIComponent(url.href)+';end';
    } else {
      window.location.href = url.href;
    }
  }}/>;
}
