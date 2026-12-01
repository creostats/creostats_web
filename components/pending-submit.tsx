'use client';

import { useFormStatus } from 'react-dom';

export function PendingSubmit({children,pendingLabel,className = 'button',name,value}:{
  children:React.ReactNode;pendingLabel:string;className?:string;name?:string;value?:string;
}) {
  const {pending} = useFormStatus();
  return <button type="submit" name={name} value={value} className={className} disabled={pending} aria-busy={pending}>
    {pending ? pendingLabel : children}
  </button>;
}
