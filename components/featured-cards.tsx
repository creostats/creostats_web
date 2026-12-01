'use client';

import { useRef, type ReactNode } from 'react';

export function FeaturedCards({layout,count,children}:{
  layout:'carousel'|'stack';count:number;children:ReactNode;
}) {
  const strip = useRef<HTMLUListElement>(null);
  const scrollable = layout === 'carousel' && count > 1;

  function move(direction:number) {
    const list = strip.current;
    if (!list) return;
    const distance = list.clientWidth * .75;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollBy({left:direction * distance,behavior:smooth ? 'smooth' : 'auto'});
  }

  return <div className="profile-feature-carousel">
    <ul ref={strip} className="profile-feature-strip" data-layout={layout} aria-label="Featured cards" tabIndex={scrollable ? 0 : undefined}>
      {children}
    </ul>
    {scrollable && <div className="profile-feature-controls">
      <button type="button" className="button secondary" aria-label="Previous featured card" onClick={()=>move(-1)}>‹</button>
      <button type="button" className="button secondary" aria-label="Next featured card" onClick={()=>move(1)}>›</button>
    </div>}
  </div>;
}
