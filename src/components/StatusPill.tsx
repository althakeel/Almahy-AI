import React from 'react';
import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type ConnectionState = 'connected' | 'failed' | 'untested' | 'empty';

export function StatusPill({ state }: { state: ConnectionState }) {
  const m = {
    connected: ['Connected', 'bg-emerald-50 text-emerald-700 ring-emerald-200', CheckCircle2],
    failed: ['Not working', 'bg-rose-50 text-rose-700 ring-rose-200', XCircle],
    untested: ['Saved, not tested', 'bg-amber-50 text-amber-800 ring-amber-200', CircleDashed],
    empty: ['Not connected', 'bg-slate-50 text-slate-500 ring-slate-200', CircleDashed],
  }[state] as [string, string, LucideIcon];
  const Icon = m[2];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ${m[1]}`}>
      <Icon size={13} /> {m[0]}
    </span>
  );
}
