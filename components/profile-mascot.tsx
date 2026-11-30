'use client';

import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { MascotCharacter } from './mascot-character';
import type { Site } from '@/lib/site';

export function ProfileMascot({animal}:{animal:NonNullable<Site['mascot']>}) {
  const [paused,setPaused] = useState(false);
  const label = paused ? 'Play mascot animation' : 'Pause mascot animation';
  return <div className="profile-mascot-overlay">
    <button type="button" className="profile-mascot-toggle" aria-label={label} title={label} onClick={()=>setPaused(value=>!value)}>
      {paused ? <Play size={15} aria-hidden="true"/> : <Pause size={15} aria-hidden="true"/>}
    </button>
    <div className="profile-mascot-route" aria-hidden="true"><MascotCharacter animal={animal} paused={paused}/></div>
  </div>;
}
