'use client';

import { useEffect, useRef, useState } from 'react';
import type { Site } from '@/lib/site';

type Animal = NonNullable<Site['mascot']>;
const routes = {
  cat:[
  {lane:24,stop:.37,enterFromLeft:true,exitToLeft:false,walkIn:2600,walkOut:3750,rest:3000,away:3200},
  {lane:67,stop:.74,enterFromLeft:false,exitToLeft:true,walkIn:2250,walkOut:2300,rest:3400,away:5600},
  ],
  rabbit:[
    {lane:42,stop:.64,enterFromLeft:false,exitToLeft:true,walkIn:1850,walkOut:2700,rest:1750,away:4200},
    {lane:85,stop:.27,enterFromLeft:true,exitToLeft:false,walkIn:1450,walkOut:3100,rest:2100,away:2800},
  ],
  fox:[
    {lane:55,stop:.23,enterFromLeft:true,exitToLeft:false,walkIn:2100,walkOut:3600,rest:2100,away:4400},
    {lane:18,stop:.53,enterFromLeft:false,exitToLeft:true,walkIn:2000,walkOut:2500,rest:2500,away:2100},
    {lane:90,stop:.75,enterFromLeft:true,exitToLeft:false,walkIn:3500,walkOut:1450,rest:1850,away:3200},
  ],
} as const;
const emotes = {cat:'🐾',rabbit:'💜',fox:'✨'};

type PetPose = 'walk' | 'rest' | 'stand';
const paint = (x:number)=>'translate3d('+x+'px,0,0)';

export function MascotCharacter({animal,paused}:{animal:Animal;paused:boolean}) {
  const lane = useRef<HTMLDivElement>(null);
  const traveler = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [pose,setPose] = useState<PetPose>('stand');
  const [facingLeft,setFacingLeft] = useState(false);
  const [showEmote,setShowEmote] = useState(false);
  const [roaming,setRoaming] = useState(false);

  useEffect(()=>{
    const track = lane.current;
    const pet = traveler.current;
    const rig = body.current;
    if (!track || !pet || !rig) return;

    const paws = Array.from(pet.querySelectorAll<HTMLElement>('[data-paw]'));
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let controller:AbortController|undefined;
    let lastEmote = performance.now();

    async function run(signal:AbortSignal) {
      function wait(ms:number) {
        return new Promise<void>((resolve)=>{
          const timer = window.setTimeout(()=>{
            signal.removeEventListener('abort',cancel);
            resolve();
          },ms);
          function cancel() {
            window.clearTimeout(timer);
            resolve();
          }
          signal.addEventListener('abort',cancel,{once:true});
        });
      }
      async function walk(from:number,to:number,duration:number) {
        pet!.style.transform = paint(to);
        const movement = pet!.animate([{transform:paint(from)},{transform:paint(to)}],
          {duration,easing:'cubic-bezier(.38,0,.62,1)'});
        const strides = Math.max(1,Math.round(Math.abs(to-from)/38));
        const cycle = {duration:duration/strides,iterations:strides,easing:'ease-in-out'};
        const gait = animal === 'rabbit'
          ? [rig!.animate([{transform:'none'},{transform:'translateY(-.65rem) rotate(-6deg)'},{transform:'none'}],cycle)]
          : paws.map((paw,index)=>{
            const angle = index === 0 || index === 3 ? -25 : 25;
            return paw.animate([
              {transform:'none'},
              {transform:'rotate('+angle+'deg)'},
              {transform:'translateY(-.09rem) rotate('+(-angle)+'deg)'},
              {transform:'none'},
            ],cycle);
          });
        const cancel = () => { movement.cancel(); gait.forEach(animation=>animation.cancel()); };
        signal.addEventListener('abort',cancel,{once:true});
        try {
          await movement.finished;
        } catch (error) {
          if (!signal.aborted) throw error;
        } finally {
          signal.removeEventListener('abort',cancel);
        }
      }

      await wait(600);
      while (!signal.aborted) {
        for (const route of routes[animal]) {
          if (signal.aborted) return;
          const width = track!.clientWidth;
          const margin = pet!.offsetWidth + 12;
          const left = -margin;
          const right = width + margin;
          const stop = Math.round(width * route.stop);

          pet!.style.top = route.lane+'%';
          setFacingLeft(!route.enterFromLeft);
          setPose('walk');
          await walk(route.enterFromLeft ? left : right,stop,route.walkIn);
          if (signal.aborted) return;

          setPose('rest');
          const now = performance.now();
          const emote = now - lastEmote >= 45000 && Math.random() < .2;
          if (emote) {
            lastEmote = now;
            setShowEmote(true);
          }
          await wait(route.rest);
          if (signal.aborted) return;

          setShowEmote(false);
          setFacingLeft(route.exitToLeft);
          setPose('walk');
          await walk(stop,route.exitToLeft ? left : right,route.walkOut);
          if (signal.aborted) return;
          await wait(route.away);
        }
      }
    }

    function syncMotion() {
      controller?.abort();
      pet!.style.removeProperty('transform');
      pet!.style.removeProperty('top');
      setPose('stand');
      setShowEmote(false);
      setFacingLeft(false);
      const play = !paused && !preference.matches;
      setRoaming(play);
      if (!play) return;
      controller = new AbortController();
      const signal = controller.signal;
      void run(signal).catch(()=>{
        if (!signal.aborted) {
          pet!.style.removeProperty('transform');
          pet!.style.removeProperty('top');
          setPose('stand');
          setShowEmote(false);
          setRoaming(false);
        }
      });
    }

    syncMotion();
    preference.addEventListener('change',syncMotion);
    return ()=>{
      controller?.abort();
      preference.removeEventListener('change',syncMotion);
    };
  },[animal,paused]);

  return <div className="profile-pet-lane" ref={lane}>
    <div className="profile-pet" ref={traveler} data-animal={animal} data-roaming={roaming} data-pose={pose} data-facing-left={facingLeft}>
      <span className="profile-pet-shadow"/>
      <div className="profile-pet-direction">
        <div className="profile-pet-rig" ref={body}>
          <span className="profile-pet-tail"/>
          <span className="profile-pet-body"/>
          <span className="profile-pet-paws"><i data-paw/><i data-paw/><i data-paw/><i data-paw/></span>
          <span className="profile-pet-head">
            <i className="profile-pet-ear"/><i className="profile-pet-ear"/>
            <span className="profile-pet-face">
              <i className="profile-pet-markings"/>
              <i className="profile-pet-eye"/><i className="profile-pet-eye"/>
              <i className="profile-pet-muzzle"/>
            </span>
          </span>
        </div>
      </div>
      {showEmote && <span className="profile-pet-emote">{emotes[animal]}</span>}
    </div>
  </div>;
}
