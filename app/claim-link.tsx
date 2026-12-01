'use client';

import { useEffect, useState } from 'react';
import { Link2 } from 'lucide-react';
import { checkCreatorUsername } from './claim-actions';

export function ClaimLink() {
  const [username,setUsername] = useState('');
  const [result,setResult] = useState<{username:string; available:boolean | null} | null>(null);
  const valid = /^[a-z][a-z0-9-]{2,29}$/.test(username);
  const current = result?.username === username ? result : null;

  useEffect(()=>{
    if (!valid) return;
    let active = true;
    const timer = setTimeout(async ()=>{
      const available = await checkCreatorUsername(username).catch(()=>null);
      if (active) setResult({username,available});
    },350);
    return ()=>{
      active = false;
      clearTimeout(timer);
    };
  },[username,valid]);

  let status = '';
  if (username) {
    if (!valid) status = 'Use 3–30 letters, numbers or hyphens, starting with a letter.';
    else if (!current) status = 'Checking availability…';
    else if (current.available === null) status = 'Availability check is temporarily unavailable.';
    else status = current.available ? 'Username available' : 'Username unavailable. Try another.';
  }

  return <div>
    <form action="/login" className="claim-link" onSubmit={event=>{
      if (!valid || current?.available !== true) event.preventDefault();
    }}>
      <input type="hidden" name="mode" value="signup"/>
      <label htmlFor="claim-username" className="sr-only">Choose your creator username</label>
      <Link2 className="claim-field-icon" size={20} aria-hidden="true"/>
      <input id="claim-username" name="username" placeholder="yourname" autoCapitalize="none" autoComplete="off"
        maxLength={30} required value={username} aria-describedby="claim-status"
        onChange={event=>{setUsername(event.target.value.toLowerCase()); setResult(null);}}/>
      <button className="button" type="submit" disabled={current?.available !== true}>
        Claim your free link
      </button>
    </form>
    <p id="claim-status" role="status" className="claim-status" data-available={current?.available ?? undefined}>{status}</p>
  </div>;
}
