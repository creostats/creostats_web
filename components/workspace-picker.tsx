'use client';

import Link from 'next/link';
import { useRef } from 'react';

export function WorkspacePicker() {
  const picker = useRef<HTMLDetailsElement>(null);
  function close() {
    if (picker.current) picker.current.open = false;
  }

  return <details className="workspace-picker" ref={picker}>
    <summary className="button secondary">Workspace <span aria-hidden="true">▾</span></summary>
    <div className="workspace-options">
      <Link href="/dashboard" onNavigate={close}>Creator workspace</Link>
      <Link href="/dashboard/sponsor" prefetch={false} onNavigate={close}>Sponsor workspace</Link>
    </div>
  </details>;
}
