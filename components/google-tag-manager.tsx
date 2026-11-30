'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

const containerId = 'GTM-PP9HTF2S';
const containerScript = 'creostats-gtm';

type TagManagerWindow = Window & {dataLayer?: Array<Record<string,unknown>>};

const publicPages:Readonly<Record<string,string>> = {
  '/':'CreoStats',
  '/discover':'Creator directory | CreoStats',
  '/partners':'Brands & Investors | CreoStats',
  '/example/creator':'Example creator | CreoStats',
};

export function GoogleTagManager() {
  const pathname = usePathname();
  const pageTitle = Object.hasOwn(publicPages,pathname) ? publicPages[pathname] : undefined;
  const lastPage = useRef<string|null>(null);

  useEffect(()=>{
    if (!pageTitle) {
      lastPage.current = null;
      return;
    }
    if (lastPage.current === pathname) return;
    const pageWindow = window as TagManagerWindow;
    const dataLayer = pageWindow.dataLayer ??= [];
    if (!document.getElementById(containerScript)) {
      dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
      const script = document.createElement('script');
      script.id = containerScript;
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id='+containerId;
      document.head.append(script);
    }
    dataLayer.push({
      event:'creostats_page_view',
      page_title:pageTitle,
      page_location:new URL(pathname,window.location.origin).href,
      page_referrer:document.referrer ? new URL(document.referrer).origin : '',
    });
    lastPage.current = pathname;
  },[pageTitle,pathname]);

  return null;
}
