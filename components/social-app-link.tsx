'use client';

import type { ComponentProps } from 'react';

import { socialAppDestination } from '@/lib/social-app';

export function SocialAppLink({destination, href, preferApp=false, ...props}:ComponentProps<'a'> & {destination:string;href:string;preferApp?:boolean}) {
  return <a {...props} href={href} onClick={event=>{
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const agent = navigator.userAgent;
    if ((!preferApp && !/Instagram/i.test(agent)) || !/Android|iPhone|iPad|iPod/i.test(agent)) return;
    const supported = socialAppDestination(destination);
    if (!supported) return;
    const {url,app} = supported;

    event.preventDefault();
    if (href.startsWith('/')) void fetch(href,{redirect:'manual',keepalive:true}).catch(()=>{});
    if (/Android/i.test(agent)) {
      window.location.href = 'intent://'+url.host+url.pathname+url.search
        +'#Intent;scheme=https;package='+app+';S.browser_fallback_url='
        +encodeURIComponent(url.href)+';end';
    } else {
      window.location.href = url.href;
    }
  }}/>;
}
