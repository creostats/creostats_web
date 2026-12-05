'use client';

import type { ComponentProps } from 'react';

const androidPackages: Readonly<Partial<Record<string,string>>> = {
  'youtube.com':'com.google.android.youtube',
  'youtu.be':'com.google.android.youtube',
  'facebook.com':'com.facebook.katana',
  'fb.watch':'com.facebook.katana',
  'snapchat.com':'com.snapchat.android',
  't.me':'org.telegram.messenger',
  'telegram.me':'org.telegram.messenger',
  'x.com':'com.twitter.android',
  'twitter.com':'com.twitter.android',
  'instagram.com':'com.instagram.android',
  'tiktok.com':'com.zhiliaoapp.musically',
  'vm.tiktok.com':'com.zhiliaoapp.musically',
  'wa.me':'com.whatsapp',
  'api.whatsapp.com':'com.whatsapp',
  'threads.net':'com.instagram.barcelona',
  'threads.com':'com.instagram.barcelona',
  'twitch.tv':'tv.twitch.android.app',
  'reddit.com':'com.reddit.frontpage',
  'pinterest.com':'com.pinterest',
  'discord.com':'com.discord',
  'discord.gg':'com.discord',
};

export function SocialAppLink({destination, href, ...props}:ComponentProps<'a'> & {destination:string;href:string}) {
  return <a {...props} href={href} onClick={event=>{
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const agent = navigator.userAgent;
    if (!/Instagram/i.test(agent) || !/Android|iPhone|iPad|iPod/i.test(agent)) return;
    let url:URL;
    try { url = new URL(destination); } catch { return; }
    const host = url.hostname.replace(/^(www|m|mobile)\./,'');
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !Object.hasOwn(androidPackages,host)) return;
    const app = androidPackages[host];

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
